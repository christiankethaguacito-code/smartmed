/**
 * Convert the new custom SVG icon to all required PNG sizes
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
const sourceSvg = path.join(baseDir, 'mipmap-xxxhdpi', 'ic_launcher.svg');

async function convertIcon() {
  console.log('🎨 Converting new Smart Med icon to PNG...\n');
  
  const svgBuffer = fs.readFileSync(sourceSvg);
  
  for (const [folder, size] of Object.entries(androidSizes)) {
    const folderPath = path.join(baseDir, folder);
    
    // Convert to PNG for regular launcher
    const pngPath = path.join(folderPath, 'ic_launcher.png');
    await sharp(svgBuffer)
      .resize(size, size)
      .png()
      .toFile(pngPath);
    
    console.log(`✓ ${folder}/ic_launcher.png (${size}x${size})`);
    
    // Convert to PNG for round launcher
    const pngRoundPath = path.join(folderPath, 'ic_launcher_round.png');
    await sharp(svgBuffer)
      .resize(size, size)
      .png()
      .toFile(pngRoundPath);
    
    console.log(`✓ ${folder}/ic_launcher_round.png (${size}x${size})`);
    
    // Copy SVG to each folder
    const svgDestPath = path.join(folderPath, 'ic_launcher.svg');
    fs.copyFileSync(sourceSvg, svgDestPath);
  }
  
  console.log('\n✅ Icon conversion complete!');
  console.log('📱 Rebuild the app to see your new icon.');
}

convertIcon().catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
