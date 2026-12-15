import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/lib/pricing.ts';

test('Plafonds, budget HT et absence de doublon CEE', () => {
  for (const type of ['maison', 'appartement']) {
    for (const classe of ['E','F','G']) {
      for (const chauffage of ['electrique','gaz','fioul','granule','pac','bois']) {
        for (const surface of [15,85,450]) {
          for (const [menageIncomeBracket,rate] of Object.entries({tres_modeste:0.80,modeste:0.60,intermediaire:0.45,superieur:0.10})) {
            const r = simulate({classe, chauffage, type, menageIncomeBracket, surface, cp:'75011'});
            const gain = classe.charCodeAt(0) - r.nouvelleClasse.charCodeAt(0);
            assert(gain >= 2);
            assert.equal(r.primeCee, 0);
            assert(r.primeMpr <= (gain === 2 ? 30000 : 40000) * rate);
            assert(r.resteAMinerMin >= 0 && r.resteAMinerMin <= r.resteAMinerMax);
            assert(r.resteAMinerMax <= r.coutTravauxMax);
            assert(!JSON.stringify(r).includes('null'));
          }
        }
      }
    }
  }
});
