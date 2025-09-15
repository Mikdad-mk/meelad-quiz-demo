# 🚀 Quick Setup Guide for Meelad Quiz

## The Issue
The quiz is showing "Loading quiz..." because there are no questions in the database yet.

## Quick Fix Steps

### 1. Create Environment File
Create a file named `.env.local` in the `meelad-quiz` folder with this content:

```env
# Database Configuration
MONGODB_URI=mongodb://localhost:27017/meelad-quiz

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Admin Credentials
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123

# Production Settings
NODE_ENV=development
```

### 2. Set Up MongoDB Database

**Option A: Local MongoDB**
- Install MongoDB locally
- Start MongoDB service
- The connection string `mongodb://localhost:27017/meelad-quiz` will work

**Option B: MongoDB Atlas (Cloud)**
- Go to https://cloud.mongodb.com
- Create a free account
- Create a cluster
- Get your connection string
- Replace `MONGODB_URI` in `.env.local` with your Atlas connection string

### 3. Add Sample Questions

1. Go to `http://localhost:3000/admin`
2. Login with username: `admin`, password: `admin123`
3. Create questions with categories:
   - വിവാഹം (Marriage)
   - കുടുംബം (Family)
   - ഖുർആൻ (Quran)
   - ജനറൽ (General)

### 4. Test the Quiz

1. Go to `http://localhost:3000`
2. You should now see the participant form instead of "Loading quiz..."

## Troubleshooting

- **Still showing "Loading quiz..."**: Check browser console for errors
- **Database connection error**: Verify MongoDB is running and `.env.local` is correct
- **Admin login not working**: Check admin credentials in `.env.local`

## Sample Questions

Here are some sample questions you can add:

**വിവാഹം (Marriage):**
- What is the Islamic term for marriage? (Nikah, Talaq, Khula, Iddah)
- How many witnesses are required for a valid Islamic marriage? (2, 3, 4, 1)

**കുടുംബം (Family):**
- What is the Islamic term for family? (Ahl, Bayt, Usra, Qawm)
- Who is considered the head of the family in Islam? (Father, Mother, Grandfather, Uncle)

**ഖുർആൻ (Quran):**
- How many chapters are in the Quran? (114, 113, 115, 112)
- What is the first chapter of the Quran? (Al-Fatiha, Al-Baqarah, Al-Imran, An-Nisa)

**ജനറൽ (General):**
- What is the Islamic greeting? (Assalamu Alaikum, Hello, Good morning, Hi)
- How many times do Muslims pray daily? (5, 3, 7, 4)

## Need Help?

If you're still having issues:
1. Check the browser console for error messages
2. Verify your MongoDB connection
3. Make sure the development server is running (`npm run dev`)
4. Try accessing `/api/test-db` to test database connection
