const Post = require("../models/Post")
const User = require("../models/User")
const Comment = require("../models/Comment")
const { trusted } = require("mongoose")
const createNotification = require('../Utils/createNotification')


exports.CreatePost = async(req,res)=>{
    try{
        const {caption,mediaUrl,mediaType,song} = req.body
        const newPost = new Post({
            user:req.user.id,
            caption,
            mediaUrl,
            mediaType,
            song
        })
        await newPost.save()

        res.status(201).json({
            message:"Post Created Succesfully",
            post:newPost
        })

    }catch(error){
        res.status(500).json({
            message:"Error Occured while Creating Post",
        })
    }
}

exports.GetAllPosts = async(req,res)=>{
    try{
        const posts = await Post.find().populate("user","username fullname profilepic").sort({createdAt:-1})
        res.status(200).json({
            message:"Posts Fetched Succesfully",
            posts
        })

    }catch(error){
        res.status(500).json({
            message:"Error Occured while Fetching Posts"

        })
    }

}

exports.ToggeLikePost = async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user.id;

    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const isLiked = post.likes.includes(userId);

    if (isLiked) {
            post.likes.pull(userId);
    } else {
            post.likes.push(userId);
            if (String(post.user) !== String(userId)) {
            const notification = await createNotification({
            recipient: post.user,
            sender: userId,
            type: "like",
            post: post._id,
            text: "liked your post",
            });

            const io = req.app.get("io");
            io.to(String(post.user)).emit("new-notification", notification);
         }
    }
    

    await post.save();

    const updatedPost = await Post.findById(postId)
      .populate("user", "username fullname profilepic");

    res.status(200).json({
      message: isLiked ? "Post Unliked" : "Post Liked",
      post: updatedPost
    });
  } catch (error) {
    res.status(500).json({
      message: "Error Occured while Toggling Like",
      error: error.message
    });
  }
};

exports.addComment = async(req,res)=>{
    try{
        const {text} = req.body
        const postId = req.params.id

        if(!text){
            return res.status(400).json({message:"Comment text is required"})
        }

        const post = await Post.findById(postId)
        if(!post){
            return res.status(404).json({message:"Post not found"})
        }
        const newComment = new Comment({
            post:postId,
            user:req.user.id,
            text
        })

        await newComment.save()
         if (String(post.user) !== String(req.user.id)) {
            const notification = await createNotification({
                recipient: post.user,
                sender: req.user.id,
                type: "comment",
                post: post._id,
                text: "commented on your post",
        });

            const io = req.app.get("io");
            io.to(String(post.user)).emit("new-notification", notification);
            }

        post.commentsCount += 1
        await post.save()

        const populatedComment = await Comment.findById(newComment._id)
        .populate("user", "username fullname profilepic");

        res.status(201).json({
            message:"Comment Added Successfully",
            comment:populatedComment
        })
    }catch(error){
        console.log("Add Comment Error:", error)
        res.status(500).json({
           
            message:"Error Occured while Adding Comment",
            error: error.message
        })
    }
}

exports.GetCommentsByPost = async(req,res)=>{
    try{
        const postId = req.params.id
        const comments = await Comment.find({post:postId}).populate("user","username fullname profilepic").sort({createdAt:-1})
        res.status(200).json({
            message:"Comments Fetched Successfully",
            comments
        })
    }catch(error){
        res.status(500).json({
            message:"Error Occured while Fetching Comments"
        })
    }       
}

exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.user.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: "You can only delete your own post" });
    }

    await post.deleteOne();

    res.status(200).json({
      message: "Post deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: "Error deleting post",
      error: error.message
    });
  }
};

exports.getPostById = async (req, res) => {
    try{
        const postId = req.params.id

        const post = await Post.findById(postId).populate("user","username fullname profilepic")

        if(!post){
            return res.status(400).json({
                message:"Post not Found"
            })
        }

        res.status(200).json({
            message:"Post Fetched Succesfully",
            post
        })
    }catch(error){
        res.status(500).json({
            message:"Error Occured while Fetching Post",
            error: error.message
        })
    }
}

exports.updateownpost = async (req, res) => {
    try{
        const postId = req.params.id
        const {caption,mediaUrl,mediaType,song} = req.body

        const post = await Post.findById(postId)
        if(!post){
            return res.status(400).json({
                message:"Post not Found"
            })
        }   
        if(post.user.toString() !== req.user.id.toString()){
            return res.status(403).json({
                message:"You can only update your own post"
            })
        }
        if (caption !== undefined) post.caption = caption;
        if (mediaUrl !== undefined) post.mediaUrl = mediaUrl;
        if (mediaType !== undefined) post.mediaType = mediaType;
        if (song !== undefined) post.song = song;
        await post.save()

        res.status(200).json({
            message:"Post Updated Successfully",
            post
        })
    }catch(error){
        res.status(500).json({
            message:"Error Occured while Updating Post",
            error: error.message
        })
    }
}

exports.toggleSavePost = async (req, res) => {
  try {
    const userId = req.user.id;
    const postId = req.params.id;

    const user = await User.findById(userId);
    const post = await Post.findById(postId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const alreadySaved = user.savedPosts.some(
      (id) => id.toString() === postId.toString()
    );

    if (alreadySaved) {
      user.savedPosts = user.savedPosts.filter(
        (id) => id.toString() !== postId.toString()
      );
    } else {
      user.savedPosts.push(postId);
    }

    await user.save();

    res.status(200).json({
      message: alreadySaved ? "Post unsaved" : "Post saved",
      saved: !alreadySaved,
      savedPosts: user.savedPosts,
    });
  } catch (error) {
    console.error("Toggle save post error:", error);
    res.status(500).json({ message: "Error while saving post" });
  }
};

exports.getSavedPosts = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate({
      path: "savedPosts",
      populate: {
        path: "user",
        select: "fullName username profilepic",
      },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      savedPosts: user.savedPosts.reverse(),
    });
  } catch (error) {
    console.error("Get saved posts error:", error);
    res.status(500).json({ message: "Error fetching saved posts" });
  }
};