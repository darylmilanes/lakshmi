export function signInMethods(sdk,auth){
 const provider=new sdk.GoogleAuthProvider()
 provider.setCustomParameters({prompt:'select_account'})
 return {
  signup:(email,password)=>sdk.createUserWithEmailAndPassword(auth,email.trim(),password),
  login:(email,password)=>sdk.signInWithEmailAndPassword(auth,email.trim(),password),
  google:()=>sdk.signInWithPopup(auth,provider),
  reset:email=>sdk.sendPasswordResetEmail(auth,email.trim()),
  logout:()=>sdk.signOut(auth)
 }
}
export function authMessage(err,host){
 switch(err.code){
 case 'auth/email-already-in-use':return 'This email already has an account. Sign in or use Forgot password.'
 case 'auth/weak-password':case 'auth/password-does-not-meet-requirements':return 'Choose a stronger password that meets the account policy.'
 case 'auth/invalid-email':return 'Enter a valid email address.'
 case 'auth/unauthorized-domain':return 'Add '+host+' in Firebase Authentication → Settings → Authorized domains. Then retry here.'
 case 'auth/popup-blocked':return 'Allow pop-ups for '+host+' in Safari or Chrome, or use email and password.'
 case 'auth/cancelled-popup-request':
 case 'auth/popup-closed-by-user':return 'Google sign-in closed before completion. Tap Google to try again.'
 case 'auth/operation-not-allowed':return 'Enable this provider under Firebase Authentication → Sign-in method.'
 case 'auth/account-exists-with-different-credential':return 'Use your original sign-in method for this email.'
 case 'auth/invalid-credential':
 case 'auth/wrong-password':
 case 'auth/user-not-found':return 'Check your email and password or reset your password.'
 case 'auth/network-request-failed':return 'Reconnect to the internet and try again.'
 case 'auth/web-storage-unsupported':
 case 'auth/operation-not-supported-in-this-environment':return 'Open this site in Safari or Chrome with site storage enabled.'
 case 'auth/too-many-requests':return 'Too many attempts. Wait before trying again.'
 default:return 'Sign-in unavailable. Try again in Safari or Chrome. '+(err.code||'')
 }
}
