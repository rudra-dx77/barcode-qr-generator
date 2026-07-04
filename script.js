document.addEventListener('DOMContentLoaded', () => {
    const userInput = document.getElementById('userInput');
    const outputContainer = document.getElementById('outputContainer');
    const emptyState = document.getElementById('emptyState');
    const barcodeCanvas = document.getElementById('barcodeCanvas');
    const qrcodeContainer = document.getElementById('qrcodeContainer');
    const downloadBtn = document.getElementById('downloadBtn');
    const logoUpload = document.getElementById('logoUpload');
    const logoPreviewContainer = document.getElementById('logoPreviewContainer');
    const logoPreview = document.getElementById('logoPreview');
    const logoName = document.getElementById('logoName');
    const removeLogoBtn = document.getElementById('removeLogoBtn');

    let currentMode = null; // 'barcode' or 'qrcode'
    let logoImage = null;

    logoUpload.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                logoImage = new Image();
                logoImage.onload = () => {
                    logoPreview.src = event.target.result;
                    logoName.textContent = file.name;
                    logoPreviewContainer.classList.remove('hidden');
                    // Regenerate code with logo if input exists
                    if (userInput.value.trim()) {
                        generateCode(userInput.value.trim());
                    }
                };
                logoImage.src = event.target.result;
            };
            reader.readAsDataURL(file);
        }
    });

    removeLogoBtn.addEventListener('click', () => {
        logoImage = null;
        logoUpload.value = '';
        logoPreviewContainer.classList.add('hidden');
        if (userInput.value.trim()) {
            generateCode(userInput.value.trim());
        }
    });

    // Helper: Check if string is a valid URL
    function isUrl(string) {
        try {
            const url = new URL(string);
            // Must have http or https protocol to be considered a proper link in this context
            return url.protocol === "http:" || url.protocol === "https:";
        } catch (_) {
            return false;
        }
    }

    // Debounce to prevent generating on every single keystroke if typing fast
    let timeoutId;

    userInput.addEventListener('input', (e) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
            generateCode(e.target.value.trim());
        }, 300); // 300ms delay
    });

    function generateCode(text) {
        if (!text) {
            outputContainer.classList.add('hidden');
            emptyState.classList.remove('hidden');
            return;
        }

        outputContainer.classList.remove('hidden');
        emptyState.classList.add('hidden');

        // Hide both initially
        barcodeCanvas.style.display = 'none';
        qrcodeContainer.style.display = 'none';
        qrcodeContainer.innerHTML = ''; // Clear previous QR

        if (isUrl(text)) {
            currentMode = 'qrcode';
            qrcodeContainer.style.display = 'flex';
            qrcodeContainer.style.justifyContent = 'center';
            // Generate QR Code
            QRCode.toCanvas(text, {
                width: 200,
                margin: 2,
                color: {
                    dark: '#000000',
                    light: '#ffffff'
                },
                errorCorrectionLevel: 'H' // High error correction to allow for center logo
            }, function (error, canvas) {
                if (error) {
                    console.error('Error generating QR Code', error);
                    return;
                }

                // If user uploaded a logo, draw it in the center
                if (logoImage) {
                    const ctx = canvas.getContext('2d');
                    const logoSize = canvas.width * 0.25; // 25% of QR width
                    const x = (canvas.width - logoSize) / 2;
                    const y = (canvas.height - logoSize) / 2;
                    
                    // Draw a white background square for the logo for readability
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(x - 2, y - 2, logoSize + 4, logoSize + 4);
                    
                    // Draw the image
                    ctx.drawImage(logoImage, x, y, logoSize, logoSize);
                }

                qrcodeContainer.appendChild(canvas);
            });
        } else {
            currentMode = 'barcode';
            barcodeCanvas.style.display = 'block';
            // Generate 1D Barcode (Code128 supports alphanumeric)
            try {
                JsBarcode(barcodeCanvas, text, {
                    format: "CODE128",
                    lineColor: "#000",
                    width: 2,
                    height: 100,
                    displayValue: true,
                    background: "#ffffff"
                });
            } catch (err) {
                // If it fails (e.g. invalid chars), we could fallback or show an error
                console.error("Barcode generation error:", err);
            }
        }
    }

    downloadBtn.addEventListener('click', () => {
        let canvasElement;
        
        if (currentMode === 'qrcode') {
            canvasElement = qrcodeContainer.querySelector('canvas');
        } else {
            canvasElement = barcodeCanvas;
        }

        if (canvasElement) {
            const image = canvasElement.toDataURL("image/png").replace("image/png", "image/octet-stream");
            const link = document.createElement('a');
            link.download = `generated-${currentMode}-${Date.now()}.png`;
            link.href = image;
            link.click();
        }
    });
});
