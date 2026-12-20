import test from 'node:test'
import assert from 'node:assert/strict'
import {signInMethods,authMessage} from './signin.js'
import config from './config.js'
test('Firebase project and domain agree',()=>{
 assert.equal(config.projectId,'lakshmi-f2ccd')
 assert.equal(config.authDomain,config.projectId+'.firebaseapp.com')
 assert.equal(config.appId.split(':')[1],config.messagingSenderId)
})
test('Google starts synchronously on user action and opens the account chooser',async()=>{
 const auth={},calls=[]
 const api=signInMethods({
 GoogleAuthProvider:class{setCustomParameters(p){this.params=p}},
 signInWithPopup:(a,p)=>{assert.equal(a,auth);calls.push(p.params.prompt);return Promise.resolve('signed in')}
 },auth)
 const pending=api.google()
 assert.deepEqual(calls,['select_account'])
 assert.equal(await pending,'signed in')
})
test('email sign-in and reset normalize email, preserve password, support sign-out',()=>{
 const auth={},capture=(...args)=>args
 const api=signInMethods({GoogleAuthProvider:class{setCustomParameters(){}},
 signInWithEmailAndPassword:capture,sendPasswordResetEmail:capture,signOut:capture},auth)
 assert.deepEqual(api.login(' me@example.com ',' a b '),[auth,'me@example.com',' a b '])
 assert.deepEqual(api.reset(' me@example.com '),[auth,'me@example.com'])
 assert.deepEqual(api.logout(),[auth])
})
test('Google failure guidance includes the actual deployed host',()=>{
 for(const code of ['auth/unauthorized-domain','auth/popup-blocked'])assert.match(authMessage({code},'example.org'),/example\.org/)
 assert.match(authMessage({code:'auth/operation-not-allowed'}),/provider/)
 assert.match(authMessage({code:'auth/popup-closed-by-user'}),/try again/)
})
test('sign-up creates an email login only',()=>{
 const auth={}
 const api=signInMethods({GoogleAuthProvider:class{setCustomParameters(){}},
 createUserWithEmailAndPassword:(...args)=>args},auth)
 assert.deepEqual(api.signup(' a@example.org ',' example '),[auth,'a@example.org',' example '])
 assert.match(authMessage({code:'auth/email-already-in-use'}),/Forgot password/)
})
