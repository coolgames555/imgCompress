import { encode } from 'https://esm.sh/@jsquash/jpeg';

document.addEventListener('DOMContentLoaded', () => {
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  const qualitySlider = document.getElementById('quality');
  const qValDisplay = document.getElementById('q-val');
  const status = document.getElementById('status');
  const downloadBtn = document.getElementById('download-btn');
  const imagePreview = document.getElementById('image-preview');
  const previewTag = document.getElementById('preview-tag');

  let downloadUrl = null;

  qualitySlider.addEventListener('input', (e) => qValDisplay.textContent = e.target.value);
  dropzone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => {
    if (e.target.files[0]) handleFile(e.target.files[0]);
  });

  async function handleFile(file) {
    status.textContent = 'Processing safely...';
    downloadBtn.style.display = 'none';

    if (downloadUrl) URL.revokeObjectURL(downloadUrl);

    const uploadedImageUrl = URL.createObjectURL(file);
    imagePreview.src = uploadedImageUrl;
    imagePreview.style.display = 'block';
    previewTag.style.display = 'block';
    previewTag.textContent = `Viewing Original File: ${file.name}`;

    try {
      const start = performance.now();
      const quality = parseInt(qualitySlider.value, 10);

      // decode and draw to an in-memory canvas for broader browser support
      const bitmap = await createImageBitmap(file);

      const MAX_WIDTH = 3840;
      let targetWidth = bitmap.width;
      let targetHeight = bitmap.height;
      if (targetWidth > MAX_WIDTH) {
        targetHeight = Math.round((bitmap.height * MAX_WIDTH) / targetWidth);
        targetWidth = MAX_WIDTH;
      }

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
      const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
      bitmap.close();

      status.textContent = 'Encoding with MozJPEG WASM...';
      const compressedBuffer = await encode(imageData, { quality });

      const compressedBlob = new Blob([compressedBuffer], { type: 'image/jpeg' });
      downloadUrl = URL.createObjectURL(compressedBlob);

      URL.revokeObjectURL(uploadedImageUrl);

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
      downloadBtn.style.display = 'block';

    } catch (err) {
      console.error(err);
      status.textContent = 'Error: ' + (err && err.message ? err.message : 'Processing failed.');
    }
  }

});