const User = require('../models/user');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sendEmail = require('../utils/sendEmail')

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
}


//या function  मुळे User Create केला जातो
const registerUser = async (req, res) => {
    const { name, email, password } = req.body;
    try {
        //या line मुळे User अगोदर exists आहे काय check  केलं जात
        const exisitingUser = await User.findOne({ email });
        if (exisitingUser) {
            return res.status(400).json({ message: 'User Already Exists' })
        }

        //User Enter केलेला password Hash केला जातो
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);


        const user = await User.create({ name, email, password: hashedPassword });
        if (user) {
            const safeName = String(name).replace(/[&<>"']/g, (character) => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            }[character]));
            const message = `
            <div style="font-family:Arial,sans-serif;color:#18181b;line-height:1.6;">
                <h2 style="color:#f97316;">Welcome to WearValut, ${safeName}!</h2>
                <p>Your account has been created successfully.</p>
                <p>You can now explore our ethnic wear collections, manage your cart, place orders, and track order updates.</p>
                <p>Thank you for joining WearValut.</p>
                <p><b>WearValut Team</b></p>
            </div>
            `;

            let emailSent = false;
            try {
                await sendEmail({
                    email,
                    subject: 'Welcome to WearValut',
                    message
                });
                emailSent = true;
            } catch (emailError) {
                console.error(`Failed to send welcome email to ${email}:`, emailError.message);
            }


            res.status(201).json({
                _id: user.id,
                email: user.email,
                role: user.role,
                emailSent,
                token: generateToken(user._id)
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        console.error('Registration failed:', error);
        res.status(500).json({ message: 'Could not register user. Please try again.' });
    }
};

//Login User
const loginUser = async (req, res)=>{
    const {email, password} = req.body;
    try{
        const user = await User.findOne({email});
        if(user && (await bcrypt.compare(password, user.password))){
            res.json({
                _id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                token: generateToken(user.id)
            });
        } else{
            res.status(400).json({message:'Invalid email or password'});
        }
    }catch(error){
        res.status(500).json({message: 'Server Error'});
    }
};

const getUsers = async (req, res)=>{
    try{
        const users = await User.find({}).select('-password');
        res.json(users);
    }catch(error){
        res.status(500).json({message:'Server Error'});
    }
};

module.exports = {registerUser, loginUser, getUsers};