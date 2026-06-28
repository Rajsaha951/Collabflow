import { BaseRepository } from './base.repository.js';
import { User } from '../models/User.js';

export class UserRepository extends BaseRepository {
  constructor() { super(User); }

  /** Returns user WITH hashed password — only for auth comparisons */
  async findByEmailWithPassword(email) {
    return this.Model.findOne({ email }).select('+password');
  }

  async findByEmail(email) {
    return this.Model.findOne({ email }).lean();
  }

  async existsByEmail(email) {
    return this.Model.exists({ email });
  }
}

export const userRepository = new UserRepository();
