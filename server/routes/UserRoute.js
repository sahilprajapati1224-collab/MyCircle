const express = require("express");
const AuthMiddleware = require("../middleware/AuthMiddleware");
const {
    GetMyProfile,
    UpdateProfile,
    getUserProfile,
    getUserPosts,
    toggleFollowUser,
    getFollowers,
    getFollowing,
    forgotPassword,
    VerifyOTP,
    ResetPassword,
    searchUsers
} = require("../controllers/UserController");
const router = express.Router();

router.get("/me", AuthMiddleware, GetMyProfile);
router.put("/update", AuthMiddleware, UpdateProfile);
router.get("/profile/:id", AuthMiddleware, getUserProfile);
router.get("/posts/:id", AuthMiddleware, getUserPosts);
router.put("/follow/:id", AuthMiddleware, toggleFollowUser);
router.get("/followers/:id", AuthMiddleware, getFollowers);
router.get("/following/:id", AuthMiddleware, getFollowing);
router.post("/forgot-password", forgotPassword);
router.post("/verify-otp", VerifyOTP);
router.post("/reset-password", ResetPassword);
router.get("/search", AuthMiddleware, searchUsers);


module.exports = router;