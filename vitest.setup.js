import '@testing-library/jest-dom'

process.env.STORAGE_MODE = 'memory'
delete process.env.MONGODB_URI
delete process.env.MONGO_URI

// Глобальні мок-функції для fetch
beforeEach(() => {
  console.error = vi.fn()
  console.log = vi.fn()
  global.fetch = vi.fn()
})

afterEach(() => {
  vi.clearAllMocks()
}) 
