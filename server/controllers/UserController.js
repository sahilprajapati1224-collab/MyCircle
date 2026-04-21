const User  = require("../models/User");
const Post = require("../models/Post");
const bcrypt = require("bcryptjs");
const nodemailer = require("nodemailer");
const sendEmail = require("../utils/sendEmail");
const createNotification = require("../Utils/createNotification");



exports.GetMyProfile = async(req,res)=>{
    try{
        const CurrentuserId = req.user.id;
        const user = await User.findById(CurrentuserId).select("-password");   // .select("-password") is used to exclude the password field from the returned user object for security reasons.
        if(!user){
            return res.status(404).json({message:"User not found"});
        }
        const postsCount = await Post.countDocuments({user:CurrentuserId})
        res.status(200).json({
            message:"Profile fetched successfully",
            user:{
                id: user._id,  
                username: user.username,
                email: user.email,
                password: user.password,
                fullName: user.fullName,
                bio: user.bio,
                profilepic: user.profilepic,
                coverphoto: user.coverphoto,
                website: user.website,
                location: user.location,
                followers: user.followers.length,
                following: user.following.length
            },
            followersCount: user.followers.length,
            followingCount: user.following.length,
            postsCount: postsCount

        });     
    } catch (error) {
        res.status(500).json({ message: "Error occurred while fetching profile" });
    }
}

exports.UpdateProfile = async(req,res)=>{
    try{
        const user = await User.findById(req.user.id);
        if(!user){
            return res.status(404).json({message:"User not found"});
        }
        const { fullName,username, bio, website, location ,coverphoto,profilepic} = req.body;
        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,
            { fullName, username, bio, website, location ,coverphoto,profilepic},
            { new: true }
        ).select("-password");
       
        res.status(200).json({      
            message:"Profile updated successfully",
            user:updatedUser
        });     
    } catch (error) {
        res.status(500).json({ message: "Error occurred while updating profile" });
    }       
}

exports.getUserProfile = async (req, res) => {
  try {
    const TargetUserId = req.params.id;
    const user = await User.findById(TargetUserId).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }
    const currentUserId = req.user.id;
    const isFollowing = user.followers.some(
    (id) => id.toString() === currentUserId.toString()
    );    

    const postsCount = await Post.countDocuments({ user: TargetUserId });
    res.status(200).json({
      message: "User profile fetched successfully",
      user,
        followersCount: user.followers.length,
        followingCount: user.following.length,
        postsCount,
        isFollowing
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching user profile",
      error: error.message
    });
  }
};

exports.getUserPosts = async (req, res) => {
  try {
    const posts = await Post.find({ user: req.params.id })
      .populate("user", "username fullName profilePhoto")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "User posts fetched successfully",
      posts
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching user posts",
      error: error.message
    });
  }
};

exports.toggleFollowUser = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user.id;

    if (targetUserId === currentUserId) {
      return res.status(400).json({
        message: "You cannot follow yourself"
      });
    }

    const currentUser = await User.findById(currentUserId);
    const targetUser = await User.findById(targetUserId);

    if (!targetUser) {
      return res.status(404).json({
        message: "Target user not found"
      });
    }

    const alreadyFollowing = currentUser.following.includes(targetUserId);

    if (alreadyFollowing) {
      currentUser.following = currentUser.following.filter(
        (id) => id.toString() !== targetUserId.toString()
      );

      targetUser.followers = targetUser.followers.filter(
        (id) => id.toString() !== currentUserId.toString()
      );

      await currentUser.save();
      await targetUser.save();

      return res.status(200).json({
        message: "User unfollowed successfully"
      });
    } else {
      currentUser.following.push(targetUserId);
      targetUser.followers.push(currentUserId);

      await currentUser.save();
      await targetUser.save();

      await createNotification({
        recipient: targetUserId,
        sender: currentUserId,
        type: "follow",
        text: `${currentUser.fullName || currentUser.username} started following you`,
      });
      return res.status(200).json({
        message: "User followed successfully"
      });
    }
  } catch (error) {
    res.status(500).json({
      message: "Error following/unfollowing user",
      error: error.message
    });
  }
};

exports.getFollowers = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate(
      "followers",
      "fullName username profilePhoto"
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      followers: user.followers,
      count: user.followers.length,
    });
  } catch (error) {
    console.log("Get followers error:", error);
    res.status(500).json({ message: "Error fetching followers" });
  }
};

exports.getFollowing = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate(
      "following",
      "fullName username profilePhoto"
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      following: user.following,
      count: user.following.length,
    });
  } catch (error) {
    console.log("Get following error:", error);
    res.status(500).json({ message: "Error fetching following" });
  }
};

const GenerateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
}
exports.forgotPassword = async(req,res)=>{
  try{
    const {email} = req.body;

    if(!email){
       return res.status(400).json({
        message:"Email is Required"
      })
    }

    const user = await User.findOne({email});
    if(!user){
      return res.status(404).json({
        message:"User with this email does not exist"
      })
    }

    const otp = GenerateOTP();

    user.resetOtp = otp;
    user.resetOtpExpire = Date.now() + 5 * 60 * 1000;
    await user.save();

   await sendEmail(
        email,
        "Password Reset OTP - MyCircle",
        `
          <p>
            Password Reset OTP - 
            <span style="color:#3b82f6;font-weight: bold;">My</span><span style="color:#22c55e;font-weight: bold;">Circle</span>
          </p>
          <p>Your OTP for password reset is <strong>${otp}</strong>.</p>
          <p>It is valid for 5 minutes.</p>
          <p>Please do not share this OTP with anyone.</p>
        `
      );
      res.status(200).json({
      message:"OTP sent to your Email Address",

    })
  }catch(err){
    console.log("Error in Forgot Password:", err);
    res.status(500).json({
      message:"Error in Forgot Password",
      error:err.message
    })
  }
}

exports.VerifyOTP = async(req,res)=>{
  try{
    const {email,otp}= req.body;
    if(!email || !otp){
      return res.status(400).json
        ({
          message:"Email and OTP are required"
        })  
      }

      const user = await User.findOne({email});
      if(!user){
        return res.status(404).json({
          message:"User with this email does not exist"
        })
      }

      if(user.resetOtp !== otp || user.resetOtpExpire < Date.now()){
        return res.status(400).json({
          message:"Invalid or Expired OTP"
        })
      }

      res.status(200).json({
        message:"OTP verified successfully"
      })
  }catch(err){
    res.status(500).json({
      message:"Error in OTP Verification",
      error:err.message
    })
}
}

exports.ResetPassword = async(req,res)=>{
  try{
    const {email,otp,newPassword} = req.body;

    if(!email || !otp || !newPassword){
      return res.status(400).json({
        message:"Email, OTP and New Password are required"
      })
    }

    const user = await User.findOne({email})

    if(!user){
      return res.status(404).json({
        message:"User with this email does not exist"
      })
    }

    if(user.resetOtp !== otp || user.resetOtpExpire < Date.now()){
      return res.status(400).json({
        message:"Invalid or Expired OTP"
      })
    }

    const hashedPassword = await bcrypt.hash(newPassword,10)

    user.password = hashedPassword
    user.resetOtp = null
    user.resetOtpExpire = null
    await user.save()

    res.status(200).json({    
      message:"Password reset successfully"
    })
  }catch(err){
    res.status(500).json({
      message:"Error in Reset Password",
      error:err.message
    })
  }
}


exports.searchUsers = async (req, res) => {
  try {
    const query = req.query.query;

    if (!query) {
      return res.status(400).json({ message: "Search query is required" });
    }

    const users = await User.find({
      $or: [
        { username: { $regex: query, $options: "i" } },
        { fullname: { $regex: query, $options: "i" } }
      ]
    }).select("username fullname profilepic");

    res.status(200).json({
      message: "Users fetched successfully",
      users
    });
  } catch (error) {
    res.status(500).json({
      message: "Error searching users",
      error: error.message
    });
  }
};