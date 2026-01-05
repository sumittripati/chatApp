const { oauth2client } = require('../config/googleConfig')
const axios = require('axios')
const jwt = require('jsonwebtoken')
const User = require('../models/user');
const Otp = require('../models/otp');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const sendEmail = require('../utils/sendEmail');


// login with google
const authController = async (req, res) => {
    try {
        const { code } = req.query
        const googleRes = await oauth2client.getToken(code)
        oauth2client.setCredentials(googleRes.tokens)

        const userRes = await axios.get(
            `https://www.googleapis.com/oauth2/v1/userinfo?alt=json&access_token=${googleRes.tokens.access_token}`)

        const { email, name, picture } = userRes.data
        let user = await User.findOne({ email })
        if (!user) {
            user = await User.create({
                name,
                email,
                image: picture
            })
        }
        const { _id } = user
        const token =
            //  jwt.sign({ _id, email },
            //      process.env.JWT_SECRET,
            //     { expiresIn: process.env.JWT_EXPIRES_IN }
            // )
            jwt.sign(
                { id: user._id },
                process.env.JWT_SECRET,
                { expiresIn: process.env.JWT_EXPIRE }
            );

        return res.status(200).json({
            success: true,
            token,
            user
        })
    } catch (error) {
        console.error("auth controller error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// const register = async (req, res, next) => {
//     try {
//         const { name, email, password } = req.body;

//         if (!name || !email || !password) {
//             const err = new Error('All fields are required');
//             success = false;
//             err.status = 400;
//             return next(err);
//         }

//         const exist = await User.findOne({ email });
//         if (exist) {
//             return res.status(400).json({ message: 'User already exists' });
//         }

//         const hashedPassword = await bcrypt.hash(password, 10);

//         const user = await User.create({
//             name,
//             email,
//             password: hashedPassword,
//         });

//         const otp = Math.floor(100000 + Math.random() * 900000);

//         const otpHash = await crypto.createHash('sha256').update(otp.toString()).digest('hex');

//         await Otp.create({
//             userId: user._id,
//             otpHash,
//             expiresAt: Date.now() + 2 * 60 * 1000,
//         })

//         await sendEmail(email, "OTP Verification", `Your OTP is ${otp}`);

//         const otpToken =
//             jwt.sign(
//                 { userId: user._id },
//                 process.env.OTP_SECRET,
//                 { expiresIn: process.env.OTP_EXPIRE }
//             )

//         res.status(200).json({ success: true, message: "OTP sent to your email", otpToken });
//     } catch (err) {
//         err = err.message;
//         console.error("register error:", err);
//         return next(err);
//     }
// }


const register = async (req, res, next) => {
  try {
    console.log("BODY:", req.body);
    console.log("FILE:", req.file);

    const { name, email, password } = req.body;

    // 👇 optional image
    let image = "";
    if (req.file) {
      image = req.file.originalname; // abhi ke liye
      // later: cloudinary url yahan aayega
    }

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const exist = await User.findOne({ email });
    if (exist) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      image, // 👈 optional image save
    });

    const otp = Math.floor(100000 + Math.random() * 900000);

    const otpHash = crypto
      .createHash("sha256")
      .update(otp.toString())
      .digest("hex");

    await Otp.create({
      userId: user._id,
      otpHash,
      expiresAt: Date.now() + 2 * 60 * 1000,
    });

    await sendEmail(email, "OTP Verification", `Your OTP is ${otp}`);

    const otpToken = jwt.sign(
      { userId: user._id },
      process.env.OTP_SECRET,
      { expiresIn: process.env.OTP_EXPIRE }
    );

    res.status(200).json({
      success: true,
      message: "OTP sent to your email",
      otpToken,
    });

  } catch (err) {
    console.error("register error:", err);
    next(err);
  }
};



// verifyOtp
// const verifyOtp = async (req, res, next) => {
//     try {
//         const { otp, verifyuser } = req.body;

//         // const decoded = jwt.verify(verifyuser, process.env.OTP_SECRET);

//         // const otpDoc = await Otp.findOne({ userId: decoded.userId });
//         // console.log("otpDoc:", otpDoc)

//         // const user = await User.findById(otpDoc.userId);


//         const otpDoc = await Otp.findOne({ userId: decode.userId });
//         if (!otpDoc)
//             return res.status(400).json({ success: false, message: "OTP not found" });

//         const user = await User.findById(decode.userId);

//         if (!user) {
//             return res.status(404).json({ message: 'User not found', success: false });
//         }

//         // const otpDoc = await Otp.findOne({ userId: user._id });
//         if (!otpDoc) {
//             return res.status(404).json({ message: 'OTP not exist', success: false });
//         }

//         if (otpDoc.expiresAt < Date.now()) {
//             return res.status(400).json({ message: 'OTP expired', success: false });
//         }

//         const otpHash = crypto.createHash('sha256').update(otp.toString()).digest('hex');

//         if (otpHash !== otpDoc.otpHash) {
//             return res.status(400).json({ message: 'Invalid OTP', success: false });
//         }

//         user.isVerified = true;
//         await user.save();
//         await Otp.deleteMany({ userId: user._id });
//         res.status(200).json({ message: 'OTP verified', success: true });
//     } catch (err) {
//         err = err.message || 'Something went wrong while verifying OTP';
//         console.error("verifyOtp error:", err);
//         success = false;
//         return next(err);
//     }
// };

const verifyOtp = async (req, res, next) => {
  try {
    const { otp } = req.body;

    // 🔐 token frontend se header me aayega
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "OTP token missing",
      });
    }

    const token = authHeader.split(" ")[1];

    // ✅ STEP 1: decode token
    const decoded = jwt.verify(token, process.env.OTP_SECRET);

    // ✅ STEP 2: find OTP
    const otpDoc = await Otp.findOne({ userId: decoded.userId });
    if (!otpDoc) {
      return res.status(400).json({
        success: false,
        message: "OTP not found",
      });
    }

    // ✅ STEP 3: find user
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // ✅ STEP 4: expiry check
    if (otpDoc.expiresAt < Date.now()) {
      return res.status(400).json({
        success: false,
        message: "OTP expired",
      });
    }

    // ✅ STEP 5: hash compare
    const otpHash = crypto
      .createHash("sha256")
      .update(otp.toString())
      .digest("hex");

    if (otpHash !== otpDoc.otpHash) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
      });
    }

    // ✅ STEP 6: verify user
    user.isVerified = true;
    await user.save();

    // ✅ STEP 7: cleanup OTP
    await Otp.deleteMany({ userId: user._id });

    res.status(200).json({
      success: true,
      message: "OTP verified successfully",
    });

  } catch (err) {
    console.error("verifyOtp error:", err);
    next(err);
  }
};


// login
const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email }).select("+password");

        if (!user) return res.status(400).json({ message: "Invalid credentials" });
        if (!user.isVerified) return res.status(401).json({ message: "Verify email" });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE });

        res.status(200).json({ success: true, message: "Login successful", token });
    } catch (error) {
        error = error.message || "Something went wrong while logging in";
        console.error("login error:", error);
        return next(err);
    }
};

// forgotPassword
const forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ message: "Email is required", success: false });

        const user = await User.findOne({ email });
        if (!user) return res.json({ message: "email not exist", success: false });

        const token = crypto.randomBytes(32).toString("hex");

        user.resetPasswordToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        user.resetPasswordExpire = Date.now() + 10 * 60 * 1000;
        await user.save();

        const link = `http://localhost:3000/reset-password/${token}`;

        await sendEmail(
            email,
            "Reset Password",
            `<a href="${link}">Reset Password</a>`);

        res.json({ success: true, message: "Reset link sent" });

    } catch (error) {
        error = error.message || "Something went wrong while resetting password";
        console.error("forgotPassword error:", error);
        return next(err);
    }
};

// resetPassword
// const resetPassword = async (req, res, next) => {

//     try {
//     const { resetToken, password } = req.params.token;

//     const tokenHash = crypto
//     .createHash("sha256")
//     .update(resetToken)
//     .digest("hex");

//     const user = await User.findOne({
//     resetPasswordToken: tokenHash,
//     resetPasswordExpire: { $gt: Date.now() },
//     });

//     if (!user) return res.status(400).json({ success: false, message: "Invalid token" });

//     user.password = await bcrypt.hash(password, 10);
//     user.resetPasswordToken = undefined;
//     user.resetPasswordExpire = undefined;
//     await user.save();
//     } catch (err) {
//       err = err.message || "something went wrong while resetting password setup";
//       success = false;
//       console.error("resetPassword error:", err);
//       return next(err);
//     }
// };


const resetPassword = async (req, res, next) => {
    try {
        const resetToken = req.params.token;
        const { password } = req.body;

        const tokenHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        const user = await User.findOne({
            resetPasswordToken: tokenHash,
            resetPasswordExpire: { $gt: Date.now() },
        });

        if (!user)
            return res.status(400).json({ success: false, message: "Invalid or expired token" });

        user.password = await bcrypt.hash(password, 10);
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;

        await user.save();

        res.json({ success: true, message: "Password reset successful" });
    } catch (err) {
        err = err.message
        console.error("resetPassword error:", err);
        success = false;
        return next(err);;
    }
};


// change password
const changePassword = async (req, res) => {
    try {
        const { oldPassword, newPassword } = req.body;

        // Logged in user id (JWT se)
        const userId = req.user.id;

        // user with password
        const user = await User.findById(userId).select("+password");

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // old password match
        const isMatch = await bcrypt.compare(oldPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: "Old password incorrect" });
        }

        // new password hash
        const hashedNewPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedNewPassword;

        await user.save();

        res.json({ success: true, message: "Password changed successfully" });

    } catch (err) {
        err = err.message || "Something went wrong while changing password";
        success = false;
        console.error("changePassword error:", err);
        return next(err);
    }
};

const resendOtp = async (req, res) => {
    try {

    } catch (error) {

    }
}


module.exports = { register, verifyOtp, login, forgotPassword, resetPassword, changePassword, resendOtp, authController };