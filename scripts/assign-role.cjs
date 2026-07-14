/**
 * Firebase Admin Custom Claims Role Assigner
 * 
 * Usage:
 * 1. Download your service account key JSON from Firebase Console:
 *    Project Settings > Service Accounts > Generate New Private Key
 * 2. Save it as 'serviceAccountKey.json' in this folder ('scripts/')
 * 3. Run: node scripts/assign-role.cjs <email> <role>
 *    Example: node scripts/assign-role.cjs john.doe@company.com office
 * 
 * Allowed roles: admin, sales, office, factory
 */

const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

const serviceAccountPath = path.join(__dirname, 'serviceAccountKey.json');

if (!fs.existsSync(serviceAccountPath)) {
  console.error('\x1b[31mError: serviceAccountKey.json is missing.\x1b[0m');
  console.log('Please download your service account JSON file from Firebase Console and place it at:');
  console.log(`  ${serviceAccountPath}`);
  process.exit(1);
}

const serviceAccount = require(serviceAccountPath);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// Grab arguments
const args = process.argv.slice(2);
if (args.length < 2) {
  console.log('\x1b[33mUsage: node scripts/assign-role.cjs <email> <role>\x1b[0m');
  console.log('Example: node scripts/assign-role.cjs user@test.com factory');
  process.exit(1);
}

const email = args[0].toLowerCase().trim();
const role = args[1].toLowerCase().trim();

const validRoles = ['admin', 'sales', 'office', 'factory'];
if (!validRoles.includes(role)) {
  console.error(`\x1b[31mError: "${role}" is not a valid system role.\x1b[0m`);
  console.log(`Must be one of: ${validRoles.join(', ')}`);
  process.exit(1);
}

async function setRole() {
  try {
    // 1. Find user in Auth by email
    const userRecord = await admin.auth().getUserByEmail(email);
    const uid = userRecord.uid;

    // 2. Set Custom claims
    await admin.auth().setCustomUserClaims(uid, { role: role });
    console.log(`\x1b[32mSuccess: Custom claim { role: "${role}" } applied to Auth UID: ${uid}\x1b[0m`);

    // 3. Sync role inside Firestore users collection
    const userDocRef = db.collection('users').doc(uid);
    const docSnap = await userDocRef.get();

    const updateData = {
      role: role,
      email: email,
      updatedAt: new Date().toISOString()
    };

    if (!docSnap.exists) {
      updateData.displayName = email.split('@')[0];
      updateData.status = 'active';
      updateData.createdAt = new Date().toISOString();
      await userDocRef.set(updateData);
    } else {
      await userDocRef.update(updateData);
    }

    console.log(`\x1b[32mSuccess: Synced user document role inside Firestore /users/${uid}\x1b[0m`);
    console.log('Changes will take effect the next time the user logs in or requests a token refresh.');
    process.exit(0);

  } catch (error) {
    console.error('\x1b[31mError executing script:\x1b[0m', error.message || error);
    process.exit(1);
  }
}

setRole();
