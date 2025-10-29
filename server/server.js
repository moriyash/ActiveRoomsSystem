import dotenv from 'dotenv';
dotenv.config();

import app from './app.js'; 
import express from 'express';
import bodyParser from 'body-parser';

const PORT = process.env.PORT || 3001;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});