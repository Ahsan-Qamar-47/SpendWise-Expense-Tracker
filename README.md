# SpendWise — Expense Tracker

SpendWise is a simple, modern web-based expense tracker that helps you manage your monthly budget, track expenses by category, and visualize your spending trends.

## Screenshot
![The Website image in black theme](images/Website-Black.png)


![The Website image in White theme](images/Website-White.png)

## Features

- Add, view, and delete expenses
- Categorize expenses (customizable categories)
- Set and update a monthly budget
- Filter expenses by month, category, and search notes
- View statistics: total spent, remaining budget, average per day
- Per-category spending summary
- Daily spend chart (powered by Chart.js)
- Export all expenses as CSV
- Light/Dark theme toggle

## Getting Started

1. **Clone or Download** this repository.
2. Open `index.html` in your web browser.
3. Start tracking your expenses!

No server or backend setup is required.

## Data Storage

All your data (expenses, categories, settings) is stored **locally in your browser** using [LocalStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage).  
No data is sent to any server. Your information stays private on your device.

- Data key: `spendwise-db-v1`
- Data includes: currency, monthly budget, categories, and all expenses

## File Structure

- `index.html` — Main HTML file
- `style.css` — Stylesheet for the app
- `script.js` — Main JavaScript logic
- `Website-Black.png`, `Website-White.png` — Logo images (not used by default)

## Dependencies

- [Chart.js](https://www.chartjs.org/) (loaded via CDN)

## License

MIT