const fs = require('fs');
const { createCanvas, loadImage } = require('canvas');

async function svgToPng(svgPath, pngPath, size) {
  try {
    // Read SVG file
    const svgContent = fs.readFileSync(svgPath, 'utf-8');
    
    // Create a data URL from SVG
    const svgDataUrl = 'data:image/svg+xml;base64,' + Buffer.from(svgContent).toString('base64');
    
    // Create canvas
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');
    
    // Load and draw image
    const img = await loadImage(svgDataUrl);
    ctx.drawImage(img, 0, 0, size, size);
    
    // Save as PNG
    const buffer = canvas.toBuffer('image/png');
    fs.writeFileSync(pngPath, buffer);
    
    console.log(`✓ Created ${pngPath}`);
  } catch (error) {
    console.error(`✗ Error creating ${pngPath}:`, error.message);
  }
}

async function convertAll() {
  console.log('Converting SVG icons to PNG...\n');
  
  const sizes = [16, 32, 48, 128];
  
  for (const size of sizes) {
    await svgToPng(
      `icons/icon${size}.svg`,
      `icons/icon${size}.png`,
      size
    );
  }
  
  console.log('\nConversion complete!');
}

convertAll().catch(console.error);