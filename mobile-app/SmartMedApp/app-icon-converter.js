/**
 * SmartMed App Icon Converter (SVG to PNG)
 * Converts generated SVG icons to PNG format using sharp
 * 
 * Prerequisites: npm install sharp
 * Run: node app-icon-converter.js
 */

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const androidSizes = {
  'mipmap-mdpi': 48,
  'mipmap-hdpi': 72,
  'mipmap-xhdpi': 96,
  'mipmap-xxhdpi': 144,
  'mipmap-xxxhdpi': 192,
};

const baseDir = path.join(__dirname, 'android', 'app', 'src', 'main', 'res');

async function convertSVGtoPNG() {
  console.log('🔄 Converting SVG to PNG...\n');
  
  for (const [folder, size] of Object.entries(androidSizes)) {
    const folderPath = path.join(baseDir, folder);
    
    // Convert regular launcher icon
    const svgPath = path.join(folderPath, 'ic_launcher.svg');
    const pngPath = path.join(folderPath, 'ic_launcher.png');
    
    await sharp(svgPath)
      .resize(size, size)
      .png()
      .toFile(pngPath);
    
    console.log(`✓ Converted ${folder}/ic_launcher.png (${size}x${size})`);
    
    // Convert round launcher icon
    const svgRoundPath = path.join(folderPath, 'ic_launcher_round.svg');
    const pngRoundPath = path.join(folderPath, 'ic_launcher_round.png');
    
    await sharp(svgRoundPath)
      .resize(size, size)
      .png()
      .toFile(pngRoundPath);
    
    console.log(`✓ Converted ${folder}/ic_launcher_round.png (${size}x${size})`);
  }
  
  console.log('\n✅ All icons converted successfully!');
  console.log('\n📱 Next: Rebuild your app to see the new icon');
  console.log('   npx react-native run-android');
}

convertSVGtoPNG().catch(err => {
  console.error('❌ Error:', err.message);
  if (err.message.includes("Cannot find module 'sharp'")) {
    console.log('\n💡 Please install sharp first:');
    console.log('   npm install sharp');
  }
});
