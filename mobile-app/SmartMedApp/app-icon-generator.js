/**
 * SmartMed App Icon Generator
 * Generates app icons for all required Android densities
 * 
 * Run: node app-icon-generator.js
 */

const fs = require('fs');
const path = require('path');

// Create SVG icon (medical pill dispenser theme)
const createSVG = (size) => `
<svg width="${size}" height="${size}" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#4CAF50;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#2E7D32;stop-opacity:1" />
    </linearGradient>
    <linearGradient id="pillGradient" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#FFFFFF;stop-opacity:1" />
      <stop offset="50%" style="stop-color:#E0E0E0;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#FFFFFF;stop-opacity:1" />
    </linearGradient>
  </defs>
  
  <!-- Background Circle -->
  <circle cx="256" cy="256" r="240" fill="url(#bgGradient)"/>
  
  <!-- Dispenser Container (rounded rectangle) -->
  <rect x="156" y="120" width="200" height="280" rx="30" ry="30" 
        fill="#FFFFFF" stroke="#2E7D32" stroke-width="8" opacity="0.95"/>
  
  <!-- Dispenser Window (showing pills inside) -->
  <rect x="176" y="150" width="160" height="120" rx="15" ry="15" 
        fill="#E3F2FD" stroke="#1976D2" stroke-width="4"/>
  
  <!-- Pills inside container (3 pills visible) -->
  <ellipse cx="220" cy="190" rx="18" ry="25" fill="url(#pillGradient)" stroke="#1976D2" stroke-width="2"/>
  <ellipse cx="260" cy="200" rx="18" ry="25" fill="url(#pillGradient)" stroke="#1976D2" stroke-width="2"/>
  <ellipse cx="300" cy="185" rx="18" ry="25" fill="url(#pillGradient)" stroke="#1976D2" stroke-width="2"/>
  
  <!-- Divider line on pills -->
  <line x1="202" y1="190" x2="238" y2="190" stroke="#1976D2" stroke-width="2"/>
  <line x1="242" y1="200" x2="278" y2="200" stroke="#1976D2" stroke-width="2"/>
  <line x1="282" y1="185" x2="318" y2="185" stroke="#1976D2" stroke-width="2"/>
  
  <!-- Display Screen (time/schedule) -->
  <rect x="196" y="290" width="120" height="40" rx="8" ry="8" 
        fill="#263238" stroke="#37474F" stroke-width="3"/>
  <text x="256" y="315" font-family="Arial, sans-serif" font-size="20" 
        fill="#4CAF50" text-anchor="middle" font-weight="bold">12:00</text>
  
  <!-- Dispense Button -->
  <circle cx="256" cy="360" r="25" fill="#FF5722" stroke="#D84315" stroke-width="4"/>
  <circle cx="256" cy="360" r="12" fill="#FFFFFF" opacity="0.3"/>
  
  <!-- Medical Cross Icon on button -->
  <rect x="253" y="350" width="6" height="20" fill="#FFFFFF" rx="2"/>
  <rect x="246" y="357" width="20" height="6" fill="#FFFFFF" rx="2"/>
</svg>
`;

// Icon sizes for Android
const androidSizes = {
  'mipmap-mdpi': 48,
  'mipmap-hdpi': 72,
  'mipmap-xhdpi': 96,
  'mipmap-xxhdpi': 144,
  'mipmap-xxxhdpi': 192,
};

// Generate SVG files for each size
const baseDir = path.join(__dirname, 'android', 'app', 'src', 'main', 'res');

console.log('🎨 SmartMed Icon Generator');
console.log('==========================\n');

Object.entries(androidSizes).forEach(([folder, size]) => {
  const folderPath = path.join(baseDir, folder);
  
  // Create SVG file
  const svgContent = createSVG(size);
  const svgPath = path.join(folderPath, 'ic_launcher.svg');
  const svgRoundPath = path.join(folderPath, 'ic_launcher_round.svg');
  
  fs.writeFileSync(svgPath, svgContent);
  fs.writeFileSync(svgRoundPath, svgContent);
  
  console.log(`✓ Generated ${folder}/ic_launcher.svg (${size}x${size})`);
});

console.log('\n📋 Next Steps:');
console.log('==============');
console.log('SVG files have been created. To convert them to PNG:');
console.log('');
console.log('Option 1: Use an online converter');
console.log('  - Visit https://cloudconvert.com/svg-to-png');
console.log('  - Upload each SVG and convert to PNG');
console.log('  - Replace the existing ic_launcher.png files');
console.log('');
console.log('Option 2: Install sharp (Node.js image library)');
console.log('  npm install sharp');
console.log('  Then run: node app-icon-converter.js');
console.log('');
console.log('Option 3: Use Android Studio');
console.log('  - Right-click android/app/src/main/res');
console.log('  - New > Image Asset');
console.log('  - Import the SVG from mipmap-xxxhdpi folder');
console.log('');
