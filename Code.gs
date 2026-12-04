// =============================================================
// 3.06 Reviews: the sheet's two doors
//   doGet:  your page ASKS for every review   (GET)
//   doPost: your page SENDS one new review    (POST)
//
// Paste this whole file into Extensions > Apps Script, save,
// then Deploy > New deployment > Web app.
// =============================================================

// Google runs doGet() when a page asks for data (a GET request).
function doGet() {
  // The first tab of this sheet. Row 1 is the header row.
  const sheet = SpreadsheetApp.getActive().getSheets()[0];
  const rows = sheet.getDataRange().getDisplayValues();

  let reviews = [];

  // Start at 1 to skip the header row.
  for (let r = 1; r < rows.length; r++) {
    // Skip empty rows.
    if (rows[r][1] === "") {
      continue;
    }
    reviews.push({
      date: rows[r][0],
      name: rows[r][1],
      rating: Number(rows[r][2]),
      comment: rows[r][3]
    });
  }

  // Newest review first.
  reviews.reverse();

  return sendJSON(reviews);
}

// Google runs doPost() when a page sends data (a POST request).
function doPost(e) {
  // The text your page sent, turned back into an object:
  // { name: "Ana", rating: 5, comment: "Best scones in town!" }
  const review = JSON.parse(e.postData.contents);

  // Don't trust the page: check the review here too.
  const rating = Number(review.rating);
  if (!review.name || !review.comment || rating < 1 || rating > 5) {
    return sendJSON({ result: "error", message: "Name, 1-5 stars, and a comment are required." });
  }

  const sheet = SpreadsheetApp.getActive().getSheets()[0];

  // One new row: Date | Name | Rating | Comment
  sheet.appendRow([new Date(), review.name, rating, review.comment]);

  return sendJSON({ result: "success" });
}

// Turns an object or array into a JSON answer for the page.
function sendJSON(data) {
  const output = ContentService.createTextOutput(JSON.stringify(data));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}
