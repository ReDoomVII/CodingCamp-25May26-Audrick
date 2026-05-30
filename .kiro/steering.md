# Project: Expense & Budget Visualizer

## Overview
A client-side web app for tracking personal expenses and visualizing spending by category. Built for RevoU Mini Coding Camp.

## Stack
- Vanilla HTML/CSS/JS (no build tools)
- Chart.js (CDN) for pie/bar charts
- localStorage for persistence

## Structure
```
index.html       # Main UI
css/style.css    # Styles + dark mode (data-theme attribute)
js/app.js        # All app logic
```

## Conventions
- No frameworks or bundlers — plain ES6+
- Dark mode toggled via `data-theme` on `<html>`
- Amounts in USD, stored as floats
- Transactions stored in localStorage as JSON array
