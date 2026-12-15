import test from 'node:test';
import assert from 'node:assert/strict';
import { pushLeadToViteUnDevis as send } from '../src/lib/viteundevis.ts';

const lead = {
  prenom: 'Jean', nom: 'Exemple', address: '1 rue Exemple', zip: '75011', city: 'Paris',
  projectZip: '69002', category: '153', timing: '3', apartment: false,
  email: 'jean@exemple.fr', phone: '+33 6 53 99 00 01', clientIp: '192.0.2.1',
  consent: 'Accord', page: '/', description: 'Isolation des combles',
};

test('Bloque les envois sans clé, sans consentement et de test', async t => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw Error(); });
  for (const change of [{consent:''}, {email:'test@example.com'}, {phone:'0600000000'}, {clientIp:'::1'}]) {
    assert.equal((await send({...lead,...change},'fake')).outcome,'skipped');
  }
  assert.equal((await send(lead,null)).outcome,'skipped');
  assert.equal(net.mock.callCount(),0);
});

test('Classe les réponses métier et distingue adresse et chantier', async t => {
  let response;
  const net = t.mock.method(globalThis, 'fetch', async () => response);
  for (const [code,id,outcome] of [[200,123,'accepted'],[200,null,'error'],[109,null,'duplicate'],[403,null,'rejected']]) {
    response = Response.json({code_retour:[{code}],devis_data:{devis_id:id}});
    assert.equal((await send(lead,'fake')).outcome,outcome);
  }
  response = new Response('error',{status:500});
  assert.equal((await send(lead,'fake')).outcome,'error');
  const [url,options] = net.mock.calls[0].arguments;
  assert.equal(url,'https://www.viteundevis.com/api/get.php');
  assert.equal(options.redirect,'error');
  for (const [field,value] of Object.entries({cp:'75011',cp_projet:'69002',cat_id:'153',delais:'3',tel:'0653990001',site_name:'zeropassoire.fr'})) {
    assert.equal(options.body.get(field),value);
  }
});
