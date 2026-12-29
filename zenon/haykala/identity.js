import { jidDecode } from '@whiskeysockets/baileys';
import config from '../config.js';
import __req1 from './elite.js';
const { isElite, addEliteNumber } = __req1;

const pure = (jid) => {
  if (!jid) return null;
  const str = String(jid);
  const decoded = jidDecode(str)?.user;
  const base = decoded || str.split('@')[0];
  const num = String(base).split(':')[0].replace(/[^0-9]/g, '');
  return num || null;
};

function getSenderIds(message) {
  const key = (message && message.key) || {};
  const isGroup = typeof key.remoteJid === 'string' && key.remoteJid.endsWith('@g.us');

  const candidates = [
    key.participant,
    key.participantPn,
    key.participantLid,
    key.senderPn,
    key.senderLid
  ];
  if (!isGroup) candidates.push(key.remoteJid);

  const ids = [];
  for (const candidate of candidates) {
    const num = pure(candidate);
    if (num && !ids.includes(num)) ids.push(num);
  }
  return ids;
}

function getOwnerIds() {
  const set = new Set();
  const push = (value) => {
    const num = pure(value);
    if (num) set.add(num);
  };
  if (Array.isArray(config.owners)) config.owners.forEach(push);
  if (config.owner) push(config.owner);
  return set;
}

function isOwnerId(id) {
  const num = pure(id);
  return !!num && getOwnerIds().has(num);
}

function recognizeSender(message) {
  const ids = getSenderIds(message);
  const owner = ids.some(isOwnerId);
  const elite = ids.some((id) => isElite(id));

  if (owner || elite) {
    for (const id of ids) addEliteNumber(id);
  }

  return { ids, isOwner: owner, isElite: elite, recognized: owner || elite };
}

export default {
  pure,
  getSenderIds,
  getOwnerIds,
  isOwnerId,
  recognizeSender
};
