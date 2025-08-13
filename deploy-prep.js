// Run this script before deploying to ensure everything is ready
console.log('🚀 Preparing for deployment...');

// Check if all required files exist
const fs = require('fs');
const path = require('path');

const requiredFiles = [
    'server.js',
    'package.json',
    '.env',
    'public/index.html',
    'public/dashboard.html',
    'public/templates.html',
    'public/activity.html',
    'public/styles.css'
];

console.log('✅ Checking required files...');
let allFilesExist = true;

requiredFiles.forEach(file => {
    if (fs.existsSync(path.join(__dirname, file))) {
        console.log(`   ✓ ${file}`);
    } else {
        console.log(`   ❌ ${file} - MISSING!`);
        allFilesExist = false;
    }
});

if (allFilesExist) {
    console.log('🎉 All files ready for deployment!');
    console.log('\n📝 Next steps:');
    console.log('1. Push code to GitHub');
    console.log('2. Connect to Render');
    console.log('3. Add environment variables');
    console.log('4. Deploy!');
} else {
    console.log('❌ Some files are missing. Please fix before deploying.');
}
