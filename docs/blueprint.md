# **App Name**: IOT Hub

## Core Features:

- Firebase Configuration: Allows users to input their Firebase project ID and connect to the database. Stores the Firebase url using the input and enables a real time db to exist at that location.
- Real-time Data Visualization: Displays soil moisture percentage, temperature, and humidity over time using line charts, updated in real-time as new data arrives.
- Current Value Stats: Shows the current/latest values for temperature, humidity, and soil moisture in stat cards at the top of the dashboard.
- Data Table Display: Presents all sensor readings in a scrollable table, with the most recent readings at the top and columns for datetime, temperature, humidity, soil_moisture_percent, and soil_moisture_raw.
- Data Export to CSV: Enables users to download all Firebase data as a CSV file, formatted with headers and named according to the current date and time.
- Date Range Filtering: Allows users to select a specific date range to view data from that period, updating the charts and table accordingly.
- Data Clearing Tool: Provides a tool to clear all data in the Firebase database, including a confirmation step for safety.

## Style Guidelines:

- Primary color: Dark yellow (#B8860B) to evoke a sense of reliability.
- Background color: Black (#000000) for a clean and modern theme.
- Accent color: Light yellow (#FFFFE0) to highlight key data points and interactive elements.
- Body and headline font: 'Inter' (sans-serif) for a modern, machined, objective feel.
- Use simple, outlined icons for clarity and a modern aesthetic.
- Circular card-based layout with CSS Grid/Flexbox for a responsive design.
- Use subtle animations and transitions for a smooth user experience.