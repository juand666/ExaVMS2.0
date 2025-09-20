import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import bcrypt from 'bcrypt';
import { db } from './db';
import { users, sessions } from '@shared/schema';
import { eq } from 'drizzle-orm';

// Configure Passport Local Strategy
passport.use(new LocalStrategy({
  usernameField: 'username',
  passwordField: 'password'
}, async (username, password, done) => {
  try {
    const userResult = await db.select().from(users).where(eq(users.username, username)).limit(1);

    if (userResult.length === 0) {
      return done(null, false, { message: 'Usuario no encontrado' });
    }

    const user = userResult[0];

    if (!user.isActive) {
      return done(null, false, { message: 'Usuario inactivo' });
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      return done(null, false, { message: 'Contraseña incorrecta' });
    }

    // Update last login
    await db.update(users)
      .set({ lastLogin: new Date().toISOString(), updatedAt: new Date().toISOString() })
      .where(eq(users.id, user.id));

    return done(null, user);
  } catch (error) {
    return done(error);
  }
}));

// Serialize user for session
passport.serializeUser((user: any, done) => {
  done(null, user.id);
});

// Deserialize user from session
passport.deserializeUser(async (id: string, done) => {
  try {
    const userResult = await db.select().from(users).where(eq(users.id, id)).limit(1);
    if (userResult.length === 0) {
      return done(null, false);
    }
    done(null, userResult[0]);
  } catch (error) {
    done(error);
  }
});

export default passport;