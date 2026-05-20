    import { decode, encode } from 'https://esm.sh/@jsquash/jpeg';

    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('file-input');
    const qualitySlider = document.getElementById('quality');
    const qValDisplay = document.getElementById('q-val');
    const status = document.getElementById('status');
    const downloadBtn = document.getElementById('download-btn');

    let downloadUrl = null;

    // Update quality label
    qualitySlider.addEventListener('input', (e) => qValDisplay.textContent = e.target.value);

    // Handle UI Clicks
    dropzone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      if (e.target.files[0]) handleFile(e.target.files[0]);
    });

    async function handleFile(file) {
      status.textContent = "Initializing WebAssembly & compressing...";
      downloadBtn.style.display = "none";
      
      if (downloadUrl) {
        URL.revokeObjectURL(downloadUrl); // Clean up memory
      }

      try {
        const start = performance.now();
        const quality = parseInt(qualitySlider.value, 10);

        // 1. Convert file to ArrayBuffer
        const arrayBuffer = await file.arrayBuffer();

        // 2. Decode JPEG structure into raw ImageData (RGBA pixels)
        const imageData = await decode(arrayBuffer);

        // 3. Compress using MozJPEG WebAssembly binary
        const compressedBuffer = await encode(imageData, { quality: quality });

        // 4. Output results to user
        const compressedBlob = new Blob([compressedBuffer], { type: 'image/jpeg' });
        downloadUrl = URL.createObjectURL(compressedBlob);

        const end = performance.now();
        const processingTime = ((end - start) / 1000).toFixed(2);

        status.innerHTML = `
          Done in ${processingTime}s!<br>
          Original: ${(file.size / 1024).toFixed(1)} KB<br>
          Compressed: ${(compressedBlob.size / 1024).toFixed(1)} KB<br>
          Saved: ${(100 - (compressedBlob.size / file.size * 100)).toFixed(1)}% space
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
        status.textContent = "Error during WASM execution. See developer console.";
      }
    }