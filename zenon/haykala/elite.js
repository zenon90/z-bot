import fs from 'fs';
import path from 'path';

let eliteNumbers = [
  '201117092028',
  '201278205911',
  '',
  '',
];

const extractPureNumber = (jid) => {
  return jid.toString().replace(/[@:].*/g, '');
};

const isElite = (number) => {
  if (!number) return false;
  const pureNumber = extractPureNumber(number);
  return eliteNumbers.includes(pureNumber);
};

const updateEliteNumbers = () => {
  const elitePath = path.join(import.meta.dirname, 'elite.js');
  const numbersStr = eliteNumbers.map(num => `  '${num}'`).join(',\n');
  const newContent = `import fs from 'fs';
import path from 'path';

let eliteNumbers = [
${numbersStr}
];

const extractPureNumber = (jid) => {
  return jid.toString().replace(/[@:].*/g, '');
};

const isElite = (number) => {
  if (!number) return false;
  const pureNumber = extractPureNumber(number);
  return eliteNumbers.includes(pureNumber);
};

const updateEliteNumbers = ${updateEliteNumbers.toString()};

const addEliteNumber = (number) => {
  if (!eliteNumbers.includes(number)) {
    eliteNumbers.push(number);
    updateEliteNumbers();
  }
};

const removeEliteNumber = (number) => {
  const index = eliteNumbers.indexOf(number);
  if (index > -1) {
    eliteNumbers.splice(index, 1);
    updateEliteNumbers();
  }
};

export default { eliteNumbers, extractPureNumber, isElite, addEliteNumber, removeEliteNumber, updateEliteNumbers };
`;
  fs.writeFileSync(elitePath, newContent);
};

const addEliteNumber = (number) => {
  if (!eliteNumbers.includes(number)) {
    eliteNumbers.push(number);
    updateEliteNumbers();
  }
};

const removeEliteNumber = (number) => {
  const index = eliteNumbers.indexOf(number);
  if (index > -1) {
    eliteNumbers.splice(index, 1);
    updateEliteNumbers();
  }
};

export default { eliteNumbers, extractPureNumber, isElite, addEliteNumber, removeEliteNumber, updateEliteNumbers };
