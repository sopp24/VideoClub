#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MB = 'https://musicbrainz.org/ws/2';
const CAA = 'https://coverartarchive.org';
const UA = 'MidnightRecordsCatalogSync/1.0 (https://github.com/sopp24/VideoClub)';
const MB_GAP = 1600, CAA_GAP = 250, RETRIES = 5;
let lastMB = 0, lastCAA = 0;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const norm = value => String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');

function argsFrom(argv) {
  const args = { perRack: 6, test: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--self-test') args.test = true;
    else if (argv[i] === '--per-rack') {
      const n = Number(argv[++i]);
      if (!Number.isInteger(n) || n < 1 || n > 24) throw new Error('--per-rack must be an integer from 1 to 24');
      args.perRack = n;
    } else throw new Error('Unknown argument: ' + argv[i]);
  }
  return args;
}
function artistCredit(parts) {
  if (!Array.isArray(parts)) return '';
  return parts.map(part => typeof part === 'string' ? part : ((part?.name || part?.artist?.name || '') + (part?.joinphrase || ''))).join('').trim();
}
function genresOf(group) {
  const names = [...(group?.genres || []), ...(group?.tags || [])].map(x => x?.name).filter(x => typeof x === 'string' && x.trim());
  return [...new Map(names.map(name => [norm(name), name.trim()])).values()].sort((a,b) => norm(a).localeCompare(norm(b)));
}
function evenSample(items, count) {
  if (count < 1 || !items.length) return [];
  if (items.length <= count) return [...items];
  if (count === 1) return [items[Math.floor((items.length - 1) / 2)]];
  return [...new Set(Array.from({length: count}, (_,i) => Math.round(i * (items.length - 1) / (count - 1))))].map(i => items[i]);
}
function rackFor(genres, seed, racks) {
  const values = genres.map(norm);
  const preferred = racks.find(rack => rack.id === seed.rackId);
  if (!preferred) throw new Error('Unknown preferred rack on seed: ' + seed.rackId);
  const matches = (preferred.match || []).map(norm);
  if (values.some(value => matches.some(match => value === match || value.startsWith(match + ' ') || value.endsWith(' ' + match)))) {
    return { rackId: preferred.id, rackSource: 'musicbrainz-genre' };
  }
  return { rackId: preferred.id, rackSource: 'editorial-seed' };
}
function yearOf(date) {
  const match = String(date || '').match(/^(\d{4})/);
  if (!match) return null;
  const year = Number(match[1]);
  return Number.isInteger(year) && year >= 1877 && year <= 2100 ? year : null;
}
function albumsOf(groups, count, allowSoundtrack = false, artistMbid = null) {
  const albums = groups.filter(x => String(x?.['primary-type'] || '').toLowerCase() === 'album')
    .filter(x => /^[a-f0-9-]{36}$/i.test(x?.id || '') && String(x?.title || '').trim())
    .filter(x => {
      const secondaryTypes = (x?.['secondary-types'] || []).map(norm);
      return secondaryTypes.length === 0 || (allowSoundtrack && secondaryTypes.every(type => type === 'soundtrack'));
    })
    .filter(x => {
      if (!artistMbid) return true;
      const creditedIds = [...new Set((x?.['artist-credit'] || [])
        .filter(part => part && typeof part === 'object' && part.artist?.id)
        .map(part => String(part.artist.id).toLowerCase()))];
      return creditedIds.length === 0 || (creditedIds.includes(artistMbid.toLowerCase()) && creditedIds.length <= 2);
    })
    .sort((a,b) => String(a['first-release-date'] || '9999').localeCompare(String(b['first-release-date'] || '9999')) || String(a.title).localeCompare(String(b.title)));
  return evenSample(albums, count);
}
function missingArt(mbid) {
  return { provider: 'Cover Art Archive', releaseGroupMbid: mbid, status: 'missing', thumbnail250: null, thumbnail500: null, original: null, sourceReleaseUrl: null, rightsNote: 'No front-cover image was available in Cover Art Archive at the time of this catalogue sync.' };
}
function secureCaaUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (!['coverartarchive.org', 'www.coverartarchive.org'].includes(url.hostname)) return null;
    if (url.protocol === 'http:') url.protocol = 'https:';
    if (url.protocol !== 'https:') return null;
    return url.href;
  } catch {
    return null;
  }
}
function frontArt(data, mbid) {
  const images = Array.isArray(data?.images) ? data.images : [];
  const front = images.find(x => x?.front === true) || images.find(x => (x?.types || []).some(t => norm(t) === 'front'));
  if (!front) return missingArt(mbid);
  const thumbnails = front.thumbnails || {};
  const thumbnail250 = secureCaaUrl(thumbnails['250'] || thumbnails.small);
  const thumbnail500 = secureCaaUrl(thumbnails['500'] || thumbnails.large);
  const original = secureCaaUrl(front.image);
  if (!original && !thumbnail500 && !thumbnail250) return missingArt(mbid);
  return { provider: 'Cover Art Archive', releaseGroupMbid: mbid, status: 'available', thumbnail250, thumbnail500, original, sourceReleaseUrl: data.release || null, rightsNote: 'Image hosted by Cover Art Archive. Copyright remains with its rightsholder; availability does not imply a reuse licence.' };
}
function validate(records, rackIds) {
  assert(Array.isArray(records), 'Catalogue must be an array');
  const seen = new Set();
  for (const [i,r] of records.entries()) {
    const label = 'record ' + (i + 1);
    assert(r && typeof r === 'object', label + ' must be an object');
    assert(/^[a-f0-9-]{36}$/i.test(r.id), label + ' has an invalid ID');
    assert(r.id === r.releaseGroupMbid, label + ' ID is not its release-group MBID');
    assert(!seen.has(r.id), label + ' duplicates MBID ' + r.id); seen.add(r.id);
    assert(typeof r.title === 'string' && r.title.trim(), label + ' has no title');
    assert(typeof r.artist === 'string' && r.artist.trim(), label + ' has no artist');
    assert(r.year === null || (Number.isInteger(r.year) && r.year >= 1877 && r.year <= 2100), label + ' has an invalid year');
    assert(Array.isArray(r.genres), label + ' genres must be an array');
    assert(rackIds.has(r.rackId), label + ' references unknown rack ' + r.rackId);
    assert(['musicbrainz-genre','editorial-seed'].includes(r.rackSource), label + ' has invalid rackSource');
    assert(r.source?.provider === 'MusicBrainz', label + ' has no MusicBrainz source');
    assert(r.source?.entityUrl === 'https://musicbrainz.org/release-group/' + r.releaseGroupMbid, label + ' has invalid source URL');
    assert(!Number.isNaN(Date.parse(r.source?.retrievedAt)), label + ' has invalid retrieval timestamp');
    assert(r.artwork?.provider === 'Cover Art Archive' && r.artwork.releaseGroupMbid === r.releaseGroupMbid, label + ' has invalid cover metadata');
    assert(['available','missing'].includes(r.artwork.status), label + ' has invalid cover status');
    if (r.artwork.status === 'available') assert(r.artwork.original || r.artwork.thumbnail500 || r.artwork.thumbnail250, label + ' has no usable cover URL');
  }
  return { count: records.length, unique: seen.size };
}
function selfTest() {
  assert.equal(norm('D’Angelo'), 'd angelo');
  assert.equal(artistCredit([{name:'Bob Marley',joinphrase:' & '},{name:'The Wailers'}]), 'Bob Marley & The Wailers');
  assert.deepEqual(evenSample([0,1,2,3,4], 3), [0,2,4]);
  assert.equal(yearOf('1982-06-25'), 1982); assert.equal(yearOf('unknown'), null);
  const racks = [{id:'jazz-blues',order:4,match:['jazz','bebop']},{id:'rock-indie',order:1,match:['rock']}];
  assert.deepEqual(rackFor(['bebop','rock'],{rackId:'rock-indie'},racks),{rackId:'rock-indie',rackSource:'musicbrainz-genre'});
  assert.deepEqual(rackFor(['bebop'],{rackId:'rock-indie'},racks),{rackId:'rock-indie',rackSource:'editorial-seed'});
  assert.deepEqual(rackFor(['rock','pop'],{rackId:'jazz-blues'},racks),{rackId:'jazz-blues',rackSource:'editorial-seed'});
  const ids = ['12345678-1234-1234-1234-123456789ab1','12345678-1234-1234-1234-123456789ab2'];
  assert.deepEqual(albumsOf([
    {id:ids[0],title:'Live at the venue','primary-type':'Album','secondary-types':['Live']},
    {id:ids[1],title:'Studio LP','primary-type':'Album','secondary-types':[]}
  ],1).map(x=>x.title),['Studio LP']);
  assert.deepEqual(albumsOf([
    {id:ids[0],title:'Large ensemble LP','primary-type':'Album','secondary-types':[],'artist-credit':[
      {artist:{id:ids[0]}},{artist:{id:ids[1]}},{artist:{id:'87654321-1234-1234-1234-123456789abc'}}
    ]},
    {id:ids[1],title:'Focused artist LP','primary-type':'Album','secondary-types':[],'artist-credit':[
      {artist:{id:ids[0]}}
    ]}
  ],1,false,ids[0]).map(x=>x.title),['Focused artist LP']);
  assert.equal(albumsOf([
    {id:ids[0],title:'Original score','primary-type':'Album','secondary-types':['Soundtrack']}
  ],1,true).length,1);
  assert.equal(albumsOf([
    {id:ids[0],title:'Compilation','primary-type':'Album','secondary-types':['Compilation']}
  ],1,true).length,0);
  const sample = [{id:ids[1],releaseGroupMbid:ids[1],title:'LP',artist:'Artist',year:1970,genres:[],rackId:'rock-indie',rackSource:'editorial-seed',source:{provider:'MusicBrainz',entityUrl:'https://musicbrainz.org/release-group/'+ids[1],retrievedAt:new Date().toISOString()},artwork:missingArt(ids[1])}];
  assert.equal(validate(sample,new Set(['rock-indie'])).count,1);
  assert.throws(() => validate(sample.concat(sample),new Set(['rock-indie'])),/duplicates/);
  const upgradedArt = frontArt({images:[{front:true,image:'http://coverartarchive.org/release/test/front.jpg',thumbnails:{'250':'http://coverartarchive.org/release/test/front-250.jpg'}}],release:'https://musicbrainz.org/release/test'},ids[0]);
  assert.equal(upgradedArt.status,'available');
  assert.equal(upgradedArt.original,'https://coverartarchive.org/release/test/front.jpg');
  assert.equal(upgradedArt.thumbnail250,'https://coverartarchive.org/release/test/front-250.jpg');
  assert.equal(frontArt({images:[{front:true,thumbnails:{'500':'http://coverartarchive.org/release/test/front-500.jpg'}}]},ids[1]).status,'available');
  assert.equal(frontArt({images:[{front:true}]},ids[1]).status,'missing');
  console.log('Catalogue sync self-tests passed.');
}
function retryMs(response, attempt) {
  const value = response?.headers?.get('retry-after');
  if (value) {
    const seconds = Number(value);
    if (Number.isFinite(seconds)) return Math.max(1000, seconds * 1000);
    const dateDelay = Date.parse(value) - Date.now();
    if (Number.isFinite(dateDelay) && dateDelay > 0) return dateDelay;
  }
  return Math.min(120000, 12000 * (2 ** attempt));
}
async function requestJson(url, provider) {
  const isMB = provider === 'MusicBrainz';
  let lastError;
  for (let attempt = 0; attempt < RETRIES; attempt++) {
    const last = isMB ? lastMB : lastCAA, gap = isMB ? MB_GAP : CAA_GAP;
    const remaining = gap - (Date.now() - last); if (remaining > 0) await wait(remaining);
    if (isMB) lastMB = Date.now(); else lastCAA = Date.now();
    let response;
    try {
      response = await fetch(url,{headers:{'User-Agent':UA,Accept:'application/json'},signal:AbortSignal.timeout(20000)});
    } catch (error) { lastError = error; if (attempt < RETRIES - 1) await wait(3000 * (2 ** attempt)); continue; }
    if (response.status === 404 && !isMB) return null;
    if (response.ok) return response.json();
    if ([429,503].includes(response.status) || response.status >= 500) { lastError = new Error(provider + ' HTTP ' + response.status); if (attempt < RETRIES - 1) await wait(retryMs(response,attempt)); continue; }
    throw new Error(provider + ' request failed (' + response.status + '): ' + url);
  }
  throw new Error(provider + ' request failed after retries: ' + (lastError?.message || url));
}
async function findArtist(seed) {
  const escaped = String(seed.artist).replace(/[\\"]/g, '\\$&');
  const query = 'artist:"' + escaped + '"';
  const url = MB + '/artist/?' + new URLSearchParams({query,fmt:'json',limit:'10'});
  const data = await requestJson(url,'MusicBrainz');
  const matches = (data.artists || []).filter(x => norm(x.name) === norm(seed.artist));
  if (!matches.length) throw new Error('No exact MusicBrainz artist match for "' + seed.artist + '". Results: ' + (data.artists || []).slice(0,4).map(x=>x.name).join(', '));
  if (matches.length > 1) {
    const narrowed = seed.disambiguation ? matches.filter(x=>norm(x.disambiguation)===norm(seed.disambiguation)) : [];
    if (narrowed.length === 1) return narrowed[0];
    const country = seed.country ? matches.filter(x=>norm(x.country)===norm(seed.country)) : [];
    if (country.length === 1) return country[0];
    matches.sort((a,b)=>Number(b.score||0)-Number(a.score||0));
    if (Number(matches[0].score||0) > Number(matches[1].score||0)) return matches[0];
    throw new Error('Ambiguous MusicBrainz artist "' + seed.artist + '"; add country/disambiguation to data/catalog-seeds.json');
  }
  return matches[0];
}
async function artistAlbums(mbid, count, allowSoundtrack = false) {
  const params = new URLSearchParams({artist:mbid,type:'album','release-group-status':'website-default',limit:'100',inc:'genres+tags+artist-credits',fmt:'json'});
  const data = await requestJson(MB + '/release-group?' + params,'MusicBrainz');
  return albumsOf(data['release-groups'] || [],count,allowSoundtrack,mbid);
}
async function makeRecord(group, seed, stamp, racks) {
  const mbid = String(group.id).toLowerCase(), genres = genresOf(group), rack = rackFor(genres,seed,racks);
  const artData = await requestJson(CAA + '/release-group/' + mbid,'Cover Art Archive');
  return {id:mbid,title:String(group.title).trim(),artist:artistCredit(group['artist-credit']) || seed.artist,releaseGroupMbid:mbid,year:yearOf(group['first-release-date']),genres,rackId:rack.rackId,rackSource:rack.rackSource,seedArtist:seed.artist,seedGenre:seed.fallbackGenre,source:{provider:'MusicBrainz',entityUrl:'https://musicbrainz.org/release-group/'+mbid,retrievedAt:stamp},artwork:artData ? frontArt(artData,mbid) : missingArt(mbid)};
}
async function main() {
  const opts = argsFrom(process.argv.slice(2)); if (opts.test) return selfTest();
  const seeds = JSON.parse(await readFile(path.join(ROOT,'data/catalog-seeds.json'),'utf8'));
  const config = JSON.parse(await readFile(path.join(ROOT,'data/genre-racks.json'),'utf8'));
  const rackIds = new Set(config.racks.map(x=>x.id)), byRack = new Map();
  for (const seed of seeds.artists) {
    assert(rackIds.has(seed.rackId),'Unknown rack on seed: '+seed.rackId);
    assert(/^[a-f0-9-]{36}$/i.test(seed.artistMbid || ''),'Invalid or missing MusicBrainz artist MBID for '+seed.artist);
    if(!byRack.has(seed.rackId)) byRack.set(seed.rackId,[]);
    byRack.get(seed.rackId).push(seed);
  }
  for (const rack of config.racks) assert(byRack.has(rack.id),'No artist seeds for rack '+rack.id);
  const stamp = new Date().toISOString(), records = [], seen = new Set();
  for (const rack of [...config.racks].sort((a,b)=>a.order-b.order)) {
    const seedsInRack = byRack.get(rack.id), each = Math.floor(opts.perRack / seedsInRack.length), remainderStart = opts.perRack % seedsInRack.length;
    for (let i=0;i<seedsInRack.length;i++) {
      const seed = seedsInRack[i], count = each + (i < remainderStart ? 1 : 0); if (!count) continue;
      console.log('MusicBrainz artist: '+seed.artist+' ('+seed.artistMbid+')');
      const groups = await artistAlbums(seed.artistMbid,count,seed.rackId === 'soundtracks-experimental');
      for (const group of groups) {
        if (seen.has(group.id)) continue;
        const record = await makeRecord(group,seed,stamp,config.racks); records.push(record); seen.add(record.id);
        console.log('  '+(record.year ?? 'Year unknown')+' — '+record.artist+': '+record.title+' [cover '+record.artwork.status+']');
      }
    }
  }
  const result = validate(records,rackIds); assert(result.count > 0,'No usable albums returned; refusing to overwrite the previous snapshot');
  const destination = path.join(ROOT,'data/catalog.json'), temp = destination+'.tmp';
  await mkdir(path.dirname(destination),{recursive:true}); await writeFile(temp,JSON.stringify(records,null,2)+'\n','utf8'); await rename(temp,destination);
  const counts = Object.fromEntries(config.racks.map(r=>[r.id,records.filter(x=>x.rackId===r.id).length]));
  const covers = records.filter(x=>x.artwork.status==='available').length;
  console.log('\nWrote '+result.count+' real release groups to data/catalog.json.');
  console.log('Front covers available: '+covers+'/'+result.count+'.'); console.log('Records per rack: '+JSON.stringify(counts));
}
main().catch(error=>{console.error(error?.stack || error);process.exitCode=1;});
