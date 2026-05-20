import { encode } from 'https://esm.sh/@jsquash/jpeg';

const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('file-input');
const qualitySlider = document.getElementById('quality');
const qValDisplay = document.getElementById('q-val');
const status = document.getElementById('status');
const downloadBtn = document.getElementById('download-btn');
const imagePreview = document.getElementById('image-preview');

let downloadUrl = null;

qualitySlider.addEventListener('input', (e) => qValDisplay.textContent = e.target.value);
dropzone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => {
  if (e.target.files[0]) handleFile(e.target.files[0]);
});

async function handleFile(file) {
  status.textContent = "Processing safely...";
  downloadBtn.style.display = "none";
  
  // Clean up previous image URL memory leaks
  if (downloadUrl) {
    URL.revokeObjectURL(downloadUrl);
  }

  // Instantly generate a local URL for the raw uploaded file and display it
  const uploadedImageUrl = URL.createObjectURL(file);
  imagePreview.src = uploadedImageUrl;
  imagePreview.style.display = "block";
  previewTag.style.display = "block";
  previewTag.textContent = `Viewing Original File: ${file.name}`;

  try {
    const start = performance.now();
    const quality = parseInt(qualitySlider.value, 10);

    // 1. Hardware decode via native browser engine
    const bitmap = await createImageBitmap(file);

    // 2. Bound constraints to safeguard memory heap allocations
    const MAX_WIDTH = 3840; 
    let targetWidth = bitmap.width;
    let targetHeight = bitmap.height;

    if (targetWidth > MAX_WIDTH) {
      targetHeight = Math.round((bitmap.height * MAX_WIDTH) / targetWidth);
      targetWidth = MAX_WIDTH;
    }

    // 3. Render context frame processing
    const canvas = new OffscreenCanvas(targetWidth, targetHeight);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
    
    const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
    bitmap.close(); // Force clean heap before running heavy calculations

    status.textContent = "Encoding with MozJPEG WASM...";

    // 4. Run native compiled WebAssembly loop optimization
    const compressedBuffer = await encode(imageData, { quality: quality });

    // 5. Wrap inside structural local download schema
    const compressedBlob = new Blob([compressedBuffer], { type: 'image/jpeg' });
    downloadUrl = URL.createObjectURL(compressedBlob);

    // Clean up the temporary uploaded source file URL from memory
    URL.revokeObjectURL(uploadedImageUrl);

    // Update the image element to show the final compressed WASM binary
    imagePreview.src = downloadUrl;
    previewTag.textContent = `Viewing Compressed Preview (${quality}% Quality)`;

    const end = performance.now();
    status.innerHTML = `
      <strong>Compression Complete!</strong><br>
      Time: ${((end - start) / 1000).toFixed(2)}s<br>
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
    downloadBtn.style.display = "block";

  } catch (err) {
    console.error(err);
    status.textContent = "Error: System ran out of internal sandbox memory.";
  }
}