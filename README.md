# FinPlan

FinPlan is a personal finance planner built with React and TypeScript. It helps you track income and expenses, set monthly budget limits, and review your financial overview in a polished, desktop-inspired interface.

## What the app includes

- A dashboard with balance, income, expense, and spending insights
- Transaction entry for income and expenses
- Budget planning with custom category limits
- A local-first experience with saved preferences and encrypted local storage
- A macOS-inspired UI with light and dark theme support

## Run locally

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm start
   ```

3. Open http://localhost:3000 in your browser.

## Build for production

```bash
npm run build
```

The production build will be generated in the build folder.

## Test

```bash
npm test -- --watch=false
```

## Notes

- Your data is stored locally in the browser, so it is available on the device/browser where you run the app.
- The app uses a local password-protected vault for saved finance data.
