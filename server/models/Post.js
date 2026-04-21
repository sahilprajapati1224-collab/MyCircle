const mongoose = require("mongoose");

const postSchema = new mongoose.Schema(
    {
        user:{
            type:mongoose.Schema.Types.ObjectId,
            ref:"User",
            required:true
        },
        caption:{
            type:String,
            default:""
        },
        mediaUrl:{
            type:String,    
            default:""
        },
        mediaType:{
            type:String,
            enum:["image","video",""],
            default:""
        },
        song:{
            title:String,
            artist:String,
            AudioUrl:String
        },
        likes:[
            {
                type:mongoose.Schema.Types.ObjectId,    
                ref:"User"
            }
        ],
        commentsCount :{
            type:Number,
            default:0
        }
    },
    {timestamps:true}       
)

module.exports = mongoose.model("Post",postSchema)