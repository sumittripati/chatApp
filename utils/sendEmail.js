const nodemailer = require("nodemailer");

const transport = nodemailer.createTransport({
    service: "Gmail",
    auth:{
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    
    }
})

const sendEmail = async(to, subject, html)=>{
    try {
        await transport.sendMail({
            from: process.env.EMAIL_FROM,
            to,
            subject,
            html
        });
        console.log("Email sent successfully");
    } catch (error) {
        console.error("Error sending email:", error);
        throw new Error("Error sending email");
    }
}

module.exports = sendEmail;