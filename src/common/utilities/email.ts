import nodemailer from "nodemailer";
import { env } from "../../config/env.service";

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: env.email, pass: env.emailPass }, // use a Gmail "App Password"
});

export const sendEmail = async ({ to, subject, html }: { to: string; subject: string; html: string }) => {
    await transporter.sendMail({ from: `"Social App" <${env.email}>`, to, subject, html });
};

export const otpTemplate = (title: string, otp: string) => `
  <div style="font-family:Arial;text-align:center">
    <h2>${title}</h2>
    <p>Your code is:</p>
    <h1 style="letter-spacing:6px">${otp}</h1>
    <p>It expires in 10 minutes.</p>
  </div>`;
