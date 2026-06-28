/**
 * BaseRepository
 * Wraps a Mongoose model with typed CRUD methods.
 * Services call repositories — never the Model directly.
 * This makes swapping the DB or mocking in tests trivial.
 */
export class BaseRepository {
  constructor(Model) {
    this.Model = Model;
  }

  async findById(id, projection = '') {
    return this.Model.findById(id).select(projection).lean();
  }

  async findOne(query, projection = '') {
    return this.Model.findOne(query).select(projection).lean();
  }

  async findMany(query = {}, { sort = {}, skip = 0, limit = 20, projection = '' } = {}) {
    return this.Model.find(query).select(projection).sort(sort).skip(skip).limit(limit).lean();
  }

  async count(query = {}) {
    return this.Model.countDocuments(query);
  }

  async create(data) {
    const doc = new this.Model(data);
    await doc.save();
    return doc.toObject();
  }

  async updateById(id, updates) {
    return this.Model.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true }).lean();
  }

  async deleteById(id) {
    return this.Model.findByIdAndDelete(id);
  }

  // Expose the raw model for complex queries that don't fit the base API
  get model() { return this.Model; }
}
