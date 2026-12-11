
// ========================================
// MIN_NETHRS_CAL V3.1
// ========================================


// ========================================
// CONNECT HTML ELEMENTS
// ========================================

const mainContainer = document.getElementById("mainContainer");

const singleTab = document.getElementById("singleTab");
const scanTab = document.getElementById("scanTab");

const singlePage = document.getElementById("singlePage");
const scanPage = document.getElementById("scanPage");

const startInput = document.getElementById("Start");
const endInput = document.getElementById("Ends");

const calculateBtn = document.getElementById("calculateBtn");

const grossResult = document.getElementById("grossHours");
const breakResult = document.getElementById("breakTime");
const netResult = document.getElementById("netHours");

const employeeBody = document.getElementById("employeeBody");
const reviewStatus = document.getElementById("reviewStatus");

const calculationArea = document.getElementById("calculationArea");
const finishArea = document.getElementById("finishArea");
const completionMessage = document.getElementById("completionMessage");

const cameraBtn = document.getElementById("cameraBtn");
const uploadBtn = document.getElementById("uploadBtn");

const cameraInput = document.getElementById("cameraInput");
const uploadInput = document.getElementById("uploadInput");

const imagePreview = document.getElementById("imagePreview");
const previewArea = document.getElementById("previewArea");

const scanStatus = document.getElementById("scanStatus");


// ========================================
// OCR ELEMENTS
// ========================================

const recogniseBtn = document.getElementById("recogniseBtn");

const ocrProgressArea = document.getElementById("ocrProgressArea");
const ocrProgress = document.getElementById("ocrProgress");
const ocrStatus = document.getElementById("ocrStatus");

const ocrResultArea = document.getElementById("ocrResultArea");
const ocrResult = document.getElementById("ocrResult");


// ========================================
// TEMPORARY VARIABLES
// ========================================

let currentImageURL = null;
let imageRequestId = 0;

let ocrRunning = false;
let ocrJobId = 0;

let activeWorker = null;


// ========================================
// LIVE SINGAPORE DATE AND TIME
// ========================================

function updateDateTime() {

    const now = new Date();

    const date = now.toLocaleDateString("en-GB", {

        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Singapore"
    });

    const time = now.toLocaleTimeString("en-GB", {

        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
        timeZone: "Asia/Singapore"
    });

    document.getElementById("currentDate").textContent = date;

    document.getElementById("currentTime").textContent = time;
}

updateDateTime();

setInterval(updateDateTime, 1000);


// ========================================
// PAGE NAVIGATION
// ========================================

function switchPage(page) {

    const isSingle = page === "single";

    singlePage.hidden = !isSingle;
    scanPage.hidden = isSingle;

    singleTab.classList.toggle("active", isSingle);
    scanTab.classList.toggle("active", !isSingle);

    singleTab.setAttribute("aria-pressed", String(isSingle));
    scanTab.setAttribute("aria-pressed", String(!isSingle));

    mainContainer.classList.toggle("wide", !isSingle);
}

singleTab.addEventListener("click", function() {

    switchPage("single");
});

scanTab.addEventListener("click", function() {

    switchPage("scan");
});


// ========================================
// AUTOMATIC TIME FORMATTING
// ========================================

function autoFormatTime(event) {

    const input = event.target;

    const value = input.value.trim();

    if (/^\d{4}$/.test(value)) {

        const hour = Number(value.slice(0, 2));

        const minute = Number(value.slice(2, 4));

        if (hour > 23 || minute > 59) {

            return;
        }

        const period = hour < 12 ? "am" : "pm";

        input.value =
            value.slice(0, 2) + ":" +
            value.slice(2, 4) + period;
    }
}


// ========================================
// PARSE WORKING TIME
// ========================================

function parseTime(time) {

    time = time.trim().toLowerCase();

    if (/^\d{4}$/.test(time)) {

        time =
            time.slice(0, 2) + ":" +
            time.slice(2, 4);
    }

    const match = time.match(
        /^(\d{1,2}):(\d{2})\s*(am|pm)?$/
    );

    if (!match) {

        return null;
    }

    const hour = Number(match[1]);

    const minute = Number(match[2]);

    const suffix = match[3];

    if (hour > 23 || minute > 59) {

        return null;
    }

    if (suffix === "am" && hour >= 12) {

        return null;
    }

    if (suffix === "pm" && hour < 12) {

        return null;
    }

    return hour * 60 + minute;
}


// ========================================
// SHARED CALCULATION ENGINE
// ========================================

function calculateShift(start, end) {

    if (!start.trim() || !end.trim()) {

        return {
            valid: false,
            error: "Missing working time."
        };
    }

    let startTotal = parseTime(start);

    let endTotal = parseTime(end);

    if (startTotal === null || endTotal === null) {

        return {
            valid: false,
            error: "Unknown time format."
        };
    }


    // Handle overnight shifts

    if (endTotal < startTotal) {

        endTotal += 1440;
    }

    const grossMinutes = endTotal - startTotal;


    // Reject identical working times

    if (grossMinutes === 0) {

        return {
            valid: false,
            error: "Identical times."
        };
    }


    // Reject working hours above 12 hours

    if (grossMinutes > 720) {

        return {
            valid: false,
            error: "Exceeds 12 hours."
        };
    }


    // ====================================
    // BREAK DEDUCTION RULES
    // ====================================

    let breakMinutes = 0;


    // 6 hours and below

    if (grossMinutes <= 360) {

        breakMinutes = 0;
    }


    // Above 6 hours to 8 hours

    else if (grossMinutes <= 480) {

        breakMinutes = 30;
    }


    // Above 8 hours but below 12 hours

    else if (grossMinutes < 720) {

        breakMinutes = 45;
    }


    // Exactly 12 hours

    else {

        breakMinutes = 60;
    }

    const netMinutes = grossMinutes - breakMinutes;

    return {

        valid: true,

        grossMinutes: grossMinutes,

        breakMinutes: breakMinutes,

        netMinutes: netMinutes,

        grossHours: grossMinutes / 60,

        breakHours: breakMinutes / 60,

        netHours: netMinutes / 60
    };
}


// ========================================
// SINGLE SHIFT CALCULATOR
// ========================================

function calculateHours() {

    const result = calculateShift(
        startInput.value,
        endInput.value
    );

    if (!result.valid) {

        grossResult.textContent =
            "Total Hours: Unknown";

        breakResult.textContent =
            "Break Time: Unknown";

        netResult.textContent =
            "Uncalculatable: " + result.error;

        netResult.classList.add("error");

        return;
    }

    grossResult.textContent =
        "Total Hours: " +
        result.grossHours.toFixed(2) + " hrs";

    breakResult.textContent =
        "Break Time: " +
        result.breakHours.toFixed(2) + " hrs";

    netResult.textContent =
        "Net Hours: " +
        result.netHours.toFixed(2) + " hrs";

    netResult.classList.remove("error");
}


// ========================================
// RESET SINGLE SHIFT RESULTS
// ========================================

function resetResult() {

    grossResult.textContent = "Total Hours: -";

    breakResult.textContent = "Break Time: -";

    netResult.textContent = "Net Hours: -";

    netResult.classList.remove("error");
}

startInput.addEventListener("input", function(event) {

    autoFormatTime(event);

    resetResult();
});

endInput.addEventListener("input", function(event) {

    autoFormatTime(event);

    resetResult();
});

calculateBtn.addEventListener("click", calculateHours);

startInput.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {

        endInput.focus();
    }
});

endInput.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {

        calculateHours();
    }
});


// ========================================
// UPDATE SCAN INTERFACE
// ========================================

function updateScanInterface() {

    const hasEmployees =
        employeeBody.children.length > 0;

    const hasImage =
        currentImageURL !== null;

    calculationArea.hidden = !hasEmployees;

    finishArea.hidden = !hasEmployees && !hasImage;
}


// ========================================
// ADD EMPLOYEE
// ========================================

function addEmployee(name = "", start = "", end = "") {

    completionMessage.hidden = true;

    const row = document.createElement("tr");

    row.innerHTML = `

        <td class="row-number"></td>

        <td>
            <input type="text"
                class="employee-name"
                placeholder="Employee name"
                aria-label="Employee name"
                autocomplete="off">
        </td>

        <td>
            <input type="text"
                class="employee-start employee-time"
                placeholder="----"
                aria-label="Start time"
                inputmode="numeric"
                autocomplete="off">
        </td>

        <td>
            <input type="text"
                class="employee-end employee-time"
                placeholder="----"
                aria-label="End time"
                inputmode="numeric"
                autocomplete="off">
        </td>

        <td class="employee-break">-</td>

        <td class="employee-net">-</td>

        <td>
            <input type="checkbox"
                class="verify-checkbox"
                aria-label="Verify calculation"
                disabled>
        </td>

        <td>
            <button class="delete-button"
                aria-label="Delete employee">
                ×
            </button>
        </td>
    `;

    const nameField =
        row.querySelector(".employee-name");

    const startField =
        row.querySelector(".employee-start");

    const endField =
        row.querySelector(".employee-end");

    const verifyField =
        row.querySelector(".verify-checkbox");

    const deleteButton =
        row.querySelector(".delete-button");


    // Set initial values

    nameField.value = name;

    startField.value = start;

    endField.value = end;


    // Recalculate when name changes

    nameField.addEventListener("input", function() {

        verifyField.checked = false;

        calculateEmployee(row);
    });


    // Recalculate when start time changes

    startField.addEventListener("input", function(event) {

        autoFormatTime(event);

        verifyField.checked = false;

        calculateEmployee(row);
    });


    // Recalculate when end time changes

    endField.addEventListener("input", function(event) {

        autoFormatTime(event);

        verifyField.checked = false;

        calculateEmployee(row);
    });


    // Verify employee

    verifyField.addEventListener("change", function() {

        row.classList.toggle(
            "verified-row",
            verifyField.checked
        );

        updateReviewStatus();
    });


    // Delete employee

    deleteButton.addEventListener("click", function() {

        row.remove();

        updateRowNumbers();

        updateReviewStatus();

        updateScanInterface();
    });


    // Keyboard navigation

    nameField.addEventListener("keydown", function(event) {

        if (event.key === "Enter") {

            startField.focus();
        }
    });

    startField.addEventListener("keydown", function(event) {

        if (event.key === "Enter") {

            endField.focus();
        }
    });


    // Insert employee row

    employeeBody.appendChild(row);

    updateRowNumbers();

    calculateEmployee(row);

    updateScanInterface();

    return row;
}


// ========================================
// CALCULATE INDIVIDUAL EMPLOYEE
// ========================================

function calculateEmployee(row) {

    const name =
        row.querySelector(".employee-name").value;

    const start =
        row.querySelector(".employee-start").value;

    const end =
        row.querySelector(".employee-end").value;

    const breakCell =
        row.querySelector(".employee-break");

    const netCell =
        row.querySelector(".employee-net");

    const verifyField =
        row.querySelector(".verify-checkbox");


    // Reset row appearance

    row.classList.remove("invalid-row");

    row.classList.remove("verified-row");

    netCell.classList.remove("invalid-result");


    // Handle empty row

    if (!name.trim() && !start.trim() && !end.trim()) {

        breakCell.textContent = "-";

        netCell.textContent = "-";

        verifyField.checked = false;

        verifyField.disabled = true;

        updateReviewStatus();

        return;
    }


    // Calculate working hours

    const result = calculateShift(start, end);


    // Invalid calculation

    if (!result.valid) {

        breakCell.textContent = "-";

        netCell.textContent = result.error;

        netCell.classList.add("invalid-result");

        row.classList.add("invalid-row");

        verifyField.checked = false;

        verifyField.disabled = true;

        updateReviewStatus();

        return;
    }


    // Display valid calculation

    breakCell.textContent =
        result.breakHours.toFixed(2);

    netCell.textContent =
        result.netHours.toFixed(2);


    // Require employee name

    verifyField.disabled = !name.trim();

    if (verifyField.disabled) {

        verifyField.checked = false;

        row.classList.add("invalid-row");
    }

    row.classList.toggle(
        "verified-row",
        verifyField.checked
    );

    updateReviewStatus();
}


// ========================================
// UPDATE EMPLOYEE ROW NUMBERS
// ========================================

function updateRowNumbers() {

    const rows = employeeBody.querySelectorAll("tr");

    rows.forEach(function(row, index) {

        row.querySelector(".row-number").textContent =
            index + 1;
    });
}


// ========================================
// UPDATE VERIFICATION STATUS
// ========================================

function updateReviewStatus() {

    const rows = employeeBody.querySelectorAll("tr");

    let employeeCount = 0;

    let verifiedCount = 0;

    let invalidCount = 0;

    rows.forEach(function(row) {

        const name =
            row.querySelector(".employee-name").value;

        const start =
            row.querySelector(".employee-start").value;

        const end =
            row.querySelector(".employee-end").value;

        const verified =
            row.querySelector(".verify-checkbox").checked;

        if (!name.trim() && !start.trim() && !end.trim()) {

            return;
        }

        employeeCount++;

        if (verified) {

            verifiedCount++;
        }

        if (row.classList.contains("invalid-row")) {

            invalidCount++;
        }
    });

    if (employeeCount === 0) {

        reviewStatus.textContent = "No employee records.";

        return;
    }

    reviewStatus.textContent =

        verifiedCount + " of " +

        employeeCount + " calculations verified. " +

        invalidCount + " incomplete or invalid record(s). " +

        (employeeCount - verifiedCount) +

        " awaiting verification.";
}


// ========================================
// ADD EMPLOYEE BUTTON
// ========================================

document.getElementById("addEmployeeBtn")

    .addEventListener("click", function() {

        const row = addEmployee();

        row.querySelector(".employee-name").focus();
    });


// ========================================
// CAMERA AND IMAGE UPLOAD
// ========================================

cameraBtn.addEventListener("click", function() {

    cameraInput.click();
});

uploadBtn.addEventListener("click", function() {

    uploadInput.click();
});


// ========================================
// IMPROVED IMAGE UPLOAD FUNCTION
// ========================================

function loadImage(event) {

    const file = event.target.files[0];

    event.target.value = "";

    if (!file) {

        return;
    }


    // Check selected file

    const validImage =
        file.type.startsWith("image/") ||
        /\.(jpg|jpeg|png|webp|gif|bmp|heic|heif)$/i.test(file.name);

    if (!validImage) {

        scanStatus.textContent =
            "Please select a valid image file.";

        return;
    }


    // Prevent mixing different sign-in sheets

    if (currentImageURL || employeeBody.children.length > 0) {

        const confirmed = confirm(

            "Replace the current sign-in sheet?\n\n" +

            "Previous calculations will be cleared " +

            "when the new image loads."
        );

        if (!confirmed) {

            return;
        }
    }


    // Create image loading request

    const requestId = ++imageRequestId;

    scanStatus.textContent = "Loading image...";

    completionMessage.hidden = true;


    // Use FileReader to read the selected photo

    const reader = new FileReader();


    // File successfully read

    reader.onload = function(e) {

        if (requestId !== imageRequestId) {

            return;
        }

        const imageData = e.target.result;

        const testImage = new Image();


        // Confirm that the browser can display the image

        testImage.onload = function() {

            if (requestId !== imageRequestId) {

                return;
            }


            // Clear previous OCR results

            clearOCRResults();


            // Clear previous temporary image

            if (
                currentImageURL &&
                currentImageURL.startsWith("blob:")
            ) {

                URL.revokeObjectURL(currentImageURL);
            }


            // Clear previous employee calculations

            employeeBody.innerHTML = "";


            // Display new image

            currentImageURL = imageData;

            imagePreview.src = imageData;

            previewArea.hidden = false;

            imagePreview.hidden = false;

            completionMessage.hidden = true;

            recogniseBtn.disabled = false;


            // Update status

            scanStatus.textContent =

                "Sign-in sheet uploaded successfully. " +

                "Press Recognise Sign-In Sheet to begin.";

            updateReviewStatus();

            updateScanInterface();
        };


        // Unsupported or damaged image

        testImage.onerror = function() {

            if (requestId !== imageRequestId) {

                return;
            }

            scanStatus.textContent =

                "The selected image cannot be displayed. " +

                "Please try a JPG or PNG photograph.";
        };


        testImage.src = imageData;
    };


    // File reading error

    reader.onerror = function() {

        if (requestId !== imageRequestId) {

            return;
        }

        scanStatus.textContent =

            "Unable to read the selected image. " +

            "Please try again.";
    };


    // Read selected image

    reader.readAsDataURL(file);
}


// ========================================
// CONNECT IMAGE UPLOAD EVENTS
// ========================================

cameraInput.addEventListener("change", loadImage);

uploadInput.addEventListener("change", loadImage);


// ========================================
// FREE OCR RECOGNITION
// ========================================

async function recogniseImage() {

    if (!currentImageURL) {

        alert("Please upload a sign-in sheet first.");

        return;
    }

    if (ocrRunning) {

        return;
    }


    // Check OCR library

    if (typeof Tesseract === "undefined") {

        ocrProgressArea.hidden = false;

        ocrStatus.textContent =

            "OCR library could not load. " +

            "Check your internet connection and refresh.";

        ocrStatus.classList.add("error");

        return;
    }


    // Create OCR job

    const jobId = ++ocrJobId;

    const sourceImage = currentImageURL;

    let worker = null;


    // Prepare interface

    ocrRunning = true;

    recogniseBtn.disabled = true;

    recogniseBtn.textContent = "Recognising...";

    ocrProgressArea.hidden = false;

    ocrResultArea.hidden = true;

    ocrResult.value = "";

    ocrProgress.value = 0;

    ocrStatus.classList.remove("error");

    ocrStatus.textContent = "Preparing OCR engine...";


    try {


        // Create Tesseract worker

        worker = await Tesseract.createWorker(

            "eng",

            1,

            {

                logger: function(message) {

                    if (jobId !== ocrJobId) {

                        return;
                    }

                    if (message.status === "recognizing text") {

                        const percentage = Math.round(
                            message.progress * 100
                        );

                        ocrProgress.value = percentage;

                        ocrStatus.textContent =

                            "Recognising text... " +

                            percentage + "%";
                    }

                    else {

                        ocrStatus.textContent =
                            message.status + "...";
                    }
                }
            }
        );


        // Check cancelled job

        if (jobId !== ocrJobId) {

            return;
        }

        activeWorker = worker;


        // Configure OCR

        await worker.setParameters({

            tessedit_pageseg_mode: "3",

            preserve_interword_spaces: "1"
        });

        if (jobId !== ocrJobId) {

            return;
        }


        // Recognise uploaded image

        const result = await worker.recognize(sourceImage);

        if (jobId !== ocrJobId) {

            return;
        }


        // Display recognised text

        const recognisedText = result.data.text.trim();

        ocrResult.value = recognisedText;

        ocrResultArea.hidden = false;

        ocrProgress.value = 100;


        // Display recognition status

        if (recognisedText.length === 0) {

            ocrStatus.textContent =

                "No readable text detected.";

            scanStatus.textContent =

                "Try a clearer photograph with better lighting.";
        }

        else {

            ocrStatus.textContent =

                "Recognition completed — 100%";

            scanStatus.textContent =

                "OCR testing completed. Review the recognised text. " +

                "Automatic employee extraction will be added later.";
        }
    }

    catch (error) {

        if (jobId === ocrJobId) {

            ocrStatus.textContent =

                "Recognition failed. Please try again.";

            ocrStatus.classList.add("error");

            scanStatus.textContent =

                "Check your internet connection or try another image.";

            console.error("OCR Error:", error);
        }
    }

    finally {


        // Release OCR worker

        if (worker) {

            try {

                await worker.terminate();

            } catch (error) {

                // Worker may already be stopped
            }
        }

        if (activeWorker === worker) {

            activeWorker = null;
        }

        if (jobId === ocrJobId) {

            ocrRunning = false;

            recogniseBtn.disabled = false;

            recogniseBtn.textContent =
                "Recognise Sign-In Sheet";
        }
    }
}


// ========================================
// RECOGNITION BUTTON
// ========================================

recogniseBtn.addEventListener("click", recogniseImage);


// ========================================
// CLEAR TEMPORARY OCR RESULTS
// ========================================

function clearOCRResults() {

    ocrJobId++;

    ocrRunning = false;


    // Stop active OCR worker

    if (activeWorker) {

        const worker = activeWorker;

        activeWorker = null;

        worker.terminate().catch(function() {

            // Worker may already be stopped
        });
    }


    // Clear OCR text

    ocrResult.value = "";

    ocrProgress.value = 0;

    ocrStatus.textContent = "";

    ocrStatus.classList.remove("error");


    // Hide OCR interface

    ocrResultArea.hidden = true;

    ocrProgressArea.hidden = true;


    // Reset recognition button

    recogniseBtn.disabled = false;

    recogniseBtn.textContent =
        "Recognise Sign-In Sheet";
}


// ========================================
// REMOVE UPLOADED IMAGE
// ========================================

function removeImage() {

    imageRequestId++;

    clearOCRResults();


    // Release temporary image

    if (
        currentImageURL &&
        currentImageURL.startsWith("blob:")
    ) {

        URL.revokeObjectURL(currentImageURL);
    }

    currentImageURL = null;


    // Remove image preview

    imagePreview.removeAttribute("src");

    previewArea.hidden = true;


    // Reset image inputs

    cameraInput.value = "";

    uploadInput.value = "";


    // Reset status

    scanStatus.textContent =

        "Upload a sign-in sheet or add employees manually.";

    updateScanInterface();
}

document.getElementById("removeImageBtn")

    .addEventListener("click", function() {

        removeImage();
    });


// ========================================
// FINISH CALCULATING
// ========================================

document.getElementById("finishBtn")

    .addEventListener("click", function() {

        const rows = Array.from(
            employeeBody.querySelectorAll("tr")
        );


        // Check unverified calculations

        const hasUnverified = rows.some(function(row) {

            const fields = row.querySelectorAll(
                'input[type="text"]'
            );

            const hasData = Array.from(fields).some(

                field => field.value.trim() !== ""
            );

            return hasData &&

                !row.querySelector(".verify-checkbox").checked;
        });


        // Confirmation message

        let message =

            "Have you finished transferring the results " +

            "onto your physical sign-in sheet?\n\n";

        if (hasUnverified) {

            message +=

                "Warning: Some calculations have not " +

                "been verified.\n\n";
        }

        if (ocrRunning) {

            message +=

                "Warning: OCR recognition is still running " +

                "and will be cancelled.\n\n";
        }

        message +=

            "All temporary employee information, OCR results " +

            "and the uploaded image will be cleared.";


        // Confirm before clearing

        if (!confirm(message)) {

            return;
        }


        // Clear all employee calculations

        employeeBody.innerHTML = "";


        // Clear image and OCR results

        removeImage();


        // Reset interface

        updateReviewStatus();

        updateScanInterface();


        // Show completion message

        completionMessage.hidden = false;

        scanStatus.textContent =

            "Ready for another sign-in sheet.";


        // Return to top

        window.scrollTo({

            top: 0,

            behavior: "auto"
        });
    });


// ========================================
// UPDATE WEBSITE VERSION
// ========================================

const footer = document.querySelector("footer");

if (footer) {

    footer.textContent = "Min_NetHrs_Cal · V3.1";
}


// ========================================
// INITIALISE WEBSITE
// ========================================

switchPage("single");

updateReviewStatus();

updateScanInterface();
