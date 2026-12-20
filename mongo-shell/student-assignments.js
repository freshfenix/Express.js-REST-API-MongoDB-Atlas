// Run in mongosh: use studentDB
use studentDB

db.assignments.drop()

db.assignments.insertMany([
  { name: 'Олена', subject: 'Математика', score: 92 },
  { name: 'Іван', subject: 'Бази даних', score: 78 },
  { name: 'Марія', subject: 'Алгоритми', score: 85 },
  { name: 'Андрій', subject: 'Фізика', score: 67 },
  { name: 'Софія', subject: 'Програмування', score: 88 }
])

// 4. Знайти всі документи з score більше 80
db.assignments.find({ score: { $gt: 80 } })

// 5. Збільшити score на 5 для одного студента з score менше 85
const studentBelow85 = db.assignments.findOne({ score: { $lt: 85 } })
db.assignments.updateOne(
  { _id: studentBelow85._id },
  { $inc: { score: 5 } }
)

// 6. Видалити документ з найнижчим score
const lowestScore = db.assignments.findOne({}, { sort: { score: 1 } })
db.assignments.deleteOne({ _id: lowestScore._id })

// 7. Вивести тільки name та score
db.assignments.find({}, { projection: { _id: 0, name: 1, score: 1 } })
