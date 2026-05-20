import { encode } from 'https://esm.sh/@jsquash/jpeg';

const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('file-input');
const qualitySlider = document.getElementById('quality');
const qValDisplay = document.getElementById('q-val');
const status = document.getElementById('status');
const downloadBtn = document.getElementById('download-btn');

let downloadUrl = null;

qualitySlider.addEventListener('input', (e) => qValDisplay.textContent = e.target.value);
dropzone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => {
  if (e.target.files[0]) handleFile(e.target.files[0]);
});

async function handleFile(file) {
  status.textContent = "Processing safely...";
  downloadBtn.style.display = "none";
  
  if (downloadUrl) {
    URL.revokeObjectURL(downloadUrl);
  }

  try {
    const start = performance.now();
    const quality = parseInt(qualitySlider.value, 10);

    // 1. Hardware decode via browser thread (Extremely memory efficient)
    const bitmap = await createImageBitmap(file);

    // 2. Sane Clamping: Prevent multi-gigabyte pixel arrays
    const MAX_WIDTH = 3840; // Clamp down to 4K resolution max
    let targetWidth = bitmap.width;
    let targetHeight = bitmap.height;

    if (targetWidth > MAX_WIDTH) {
      targetHeight = Math.round((bitmap.height * MAX_WIDTH) / targetWidth);
      targetWidth = MAX_WIDTH;
    }

    // 3. Use an OffscreenCanvas to quickly generate clean ImageData bytes
    const canvas = new OffscreenCanvas(targetWidth, targetHeight);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
    
    // Extract the raw pixel data smoothly
    const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
    
    // Crucial cleanup: Destroy the bitmap reference immediately to drop RAM usage
    bitmap.close();

    status.textContent = "Encoding with MozJPEG WASM...";

    // 4. Run MozJPEG on the perfectly-sized pixel payload
    const compressedBuffer = await encode(imageData, { quality: quality });

    // 5. Package output
    const compressedBlob = new Blob([compressedBuffer], { type: 'image/jpeg' });
    downloadUrl = URL.createObjectURL(compressedBlob);

    const end = performance.now();
    status.innerHTML = `
      Done in ${((end - start) / 1000).toFixed(2)}s!<br>
      Original: ${(file.size / 1024 / 1024).toFixed(2)} MB<br>
      Compressed: ${(compressedBlob.size / 1024 / 1024).toFixed(2)} MB
    `;

    downloadBtn.onclick = () => {
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `optimized_${file.name}`;
      a.click();
    };
    downloadBtn.style.display = "block";

  } catch (err) {
    console.error(err);
    status.textContent = "Error: System ran out of internal sandbox memory.";
  }
}