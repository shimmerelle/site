# Shimmerelle storefront

This folder is Shimmerelle's static jewellery storefront for GitHub Pages. There is no payment checkout: a customer builds a bag and opens a WhatsApp message to send the order to you. Product photos are shown in a small gallery when multiple image filenames are listed in the `image` column.

## Add and update products

1. Open `products.csv` in Excel. Keep the first row (the column names) unchanged.
2. Use one row for each color of a design. Repeat the same `id` and `name` for its color rows. The site groups matching rows into one product card with color swatches.
3. Enter one color in `colors` per row (example: `orange` on one row and `blue` on the next). Common names such as `rose gold`, `champagne`, `baby pink`, and CSS color names such as `dark blue` become clickable swatches automatically. For a custom shade, enter its hex code instead (example: `#bf9f7c`).
4. Put each product photo in `images/`. In that row's `image` cell, list photos for that color (example: `sunrise-orange-front.jpg; sunrise-orange-back.jpg`). Use the exact filename and capitalization. Separate multiple photos with semicolons.
5. Repeat shared details such as category, price, description, and availability on each color row. If a color has its own price or availability, enter it on that row.
6. Set `featured` to `TRUE` to sort that design ahead of other products.
7. In Excel choose **Save As → CSV UTF-8 (Comma delimited)** and save over `products.csv`. Excel may warn that CSV does not preserve workbook formatting; that is expected. The website reads the CSV data only.
8. Add/commit the updated CSV and photos to your GitHub repository. GitHub Pages will show them after the deployment finishes.

Example rows for one design:

| id | name | colors | image |
| --- | --- | --- | --- |
| drop-01 | Amberbelle Drops | orange | `Amberbell orange 1.png; Amberbell orange 2.png` |
| drop-01 | Amberbelle Drops | blue | `Amberbell blue 1.png; Amberbell blue 2.png` |

### Columns

| Column | What to enter |
| --- | --- |
| `id` | Unique short product key |
| `name` | Product name |
| `category` | Category shown in the filters |
| `price` | Numeric guide price |
| `currency` | Currency code, e.g. `INR` |
| `colors` | One color name or hex value per row; repeat the same `id` and `name` for color variants |
| `image` | Photo filenames for that row's color, under `images/`; separate multiple views with semicolons |
| `description` | Short product description |
| `available` | `TRUE` or `FALSE` |
| `featured` | `TRUE` or `FALSE` |

## WhatsApp setup

The WhatsApp checkout number is configured in `config.js`. The customer reviews and sends the prefilled order message in WhatsApp. The cart uses the listed prices as estimates and says the final amount will be confirmed in chat.

## Publish on GitHub Pages

Put `index.html`, `styles.css`, `brand.css`, `app.js`, `config.js`, `products.csv`, `Logo without text.png`, and the `images/` folder at the root of a GitHub repository. In the repository, open **Settings → Pages**, select deployment from the `main` branch and `/ (root)`, then save. GitHub Pages will publish the site. Product details and photos in a public repository are visible to visitors.

## Preview

On macOS, double-click `Preview.command` to start a local web server and open the preview automatically; products and photos will load normally. Close the Terminal window to stop the preview. Alternatively, run `python3 -m http.server 8000` from this folder and open `http://localhost:8000`. Double-clicking `index.html` directly shows a CSV picker because browsers block web pages opened from `file://` from automatically reading neighboring files.

If the live page cannot load products, check that `products.csv` was committed to the repository and deployed alongside the site files. Open the catalog URL directly in a browser (for example, `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/products.csv`); it should display the CSV text. GitHub Pages URLs are case-sensitive.
