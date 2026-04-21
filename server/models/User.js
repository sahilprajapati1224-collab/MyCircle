const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
    username:{
        type:String,
        required:true,
        unique:true,
        trim:true
    },
    email:{
        type:String,
        required:true,
        unique:true,
        trim:true
    },
    password:{
        type:String,
        required:true

    },
    fullName:{
        type:String,
        default:""
    },
    bio:{
        type:String,
        default:""
    },

    profilepic:{
        type:String,
        default:""
    },
    coverphoto:{
        type:String,
        default:""
    },
    website:{
        type:String,
        default:""
        
    },
    location:{
        type:String,
        default:""
    },
    followers:[
        {
            type:mongoose.Schema.Types.ObjectId,
            ref:"User"
        }
    ],
    following:[
        {
            type:mongoose.Schema.Types.ObjectId,    
            ref:"User"
        }
    ],
    resetOtp:{
        type:String,
            default:null
    },
    resetOtpExpire:{
        type:Date,
        default:null
    },
    savedPosts:[
        {
            type:mongoose.Schema.Types.ObjectId,
            ref:"Post"
        }
    ]

},
    {timestamps:true}
)

module.exports = mongoose.model("User",userSchema)