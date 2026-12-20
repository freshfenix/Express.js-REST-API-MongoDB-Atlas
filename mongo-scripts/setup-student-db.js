const studentDB = db.getSiblingDB('studentDB')
const assignments = studentDB.assignments

assignments.drop()

const inserted = assignments.insertMany([
  { name: 'Олена', subject: 'Математика', score: 92 },
  { name: 'Іван', subject: 'Бази даних', score: 78 },
  { name: 'Марія', subject: 'Алгоритми', score: 85 },
  { name: 'Андрій', subject: 'Фізика', score: 67 },
  { name: 'Софія', subject: 'Програмування', score: 88 }
])

print(`Inserted ${Object.keys(inserted.insertedIds).length} documents`)

print('Documents with score greater than 80:')
printjson(assignments.find({ score: { $gt: 80 } }).toArray())

const studentBelow85 = assignments.findOne({ score: { $lt: 85 } })
const updated = assignments.updateOne(
  { _id: studentBelow85._id },
  { $inc: { score: 5 } }
)
print(`Updated ${updated.modifiedCount} student below 85`)

const lowestScore = assignments.findOne({}, { sort: { score: 1 } })
const deleted = assignments.deleteOne({ _id: lowestScore._id })
print(`Deleted lowest-score student: ${deleted.deletedCount}`)

print('Projected name and score:')
printjson(assignments.find({}, { projection: { _id: 0, name: 1, score: 1 } }).toArray())
