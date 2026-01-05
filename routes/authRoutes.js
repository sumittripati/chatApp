const express = require("express");
const router = express.Router();
const {register, verifyOtp, login, forgotPassword, resetPassword, changePassword, authController} = require("../controller/authController");
const auth = require("../middliware/authMiddleware");
const upload = require("../middliware/multer"); 

// Register
router.post("/register", upload.single("image"), register);

// Verify OTP
router.post("/otpverify", verifyOtp);

// Login
router.post("/login", login);

// Forgot Password
router.post("/forgot-password", forgotPassword);

// Reset Password
router.post("/reset-password/:token", resetPassword);

// Change Password
router.post("/change-password", auth, changePassword);

//login with google
router.get('/google', authController)

router.get("/me", auth, (req, res) => {
  res.json({
    success: true,
    user: req.user
  })
})


module.exports = router;