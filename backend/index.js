import express from 'express';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import cors from 'cors';

import chatbotRoute from './routes/chatbot.route.js'

const app = express()
dotenv.config()

const port = process.env.PORT || 3000

//Middlewares
app.use(express.json());
app.use(cors())

//Database connection code
const connectWithRetry = () => {
  console.log("Attempting to connect to MongoDB...");
  mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 5000,
  })
    .then(() => {
        console.log("Connected to MongoDB successfully");
    }).catch((error) => {
        console.error("Critical: Error connecting to MongoDB:", error.message);
        if (error.message.includes('ENOTFOUND')) {
          console.error("DNS Resolution Error: Please check your internet connection or cluster status.");
        }
        console.log("Retrying in 5 seconds...");
        setTimeout(connectWithRetry, 5000);
    });
};

connectWithRetry();


    //Defining Routes
    app.use("/bot/v1/", chatbotRoute)




app.listen(port, () => {
    console.log(`Server running on port ${port}`)
})
