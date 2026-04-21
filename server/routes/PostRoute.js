const express = require('express')
const router = express.Router()
const {CreatePost,GetAllPosts,ToggeLikePost,addComment,GetCommentsByPost,deletePost,getPostById,updateownpost,getSavedPosts,toggleSavePost} = require("../controllers/PostController")
const AuthMiddleware = require("../middleware/AuthMiddleware")

router.post("/create", AuthMiddleware, CreatePost)
router.get("/feed", AuthMiddleware, GetAllPosts)
router.get("/saved", AuthMiddleware, getSavedPosts)
router.put("/save/:id", AuthMiddleware, toggleSavePost)
router.put("/like/:id", AuthMiddleware, ToggeLikePost)
router.post("/comment/:id", AuthMiddleware, addComment)
router.get("/comments/:id", AuthMiddleware, GetCommentsByPost)
router.delete("/delete/:id", AuthMiddleware, deletePost)
router.put("/updatepost/:id", AuthMiddleware, updateownpost)
router.get("/:id", AuthMiddleware, getPostById)


module.exports = router;