const request = require("supertest");
const app = require("..");
const { clearDatabase } = require("../db.connection");

const testAgent = request(app);

describe("lab testing:", () => {
  let newUser, token;

  afterEach(async () => {
    await clearDatabase();
  });

  beforeEach(async () => {
    newUser = { name: "Mona", email: "mona@example.com", password: "12345" };
    await testAgent.post("/api/user/signup").send(newUser);

    const resLogin = await testAgent.post("/api/user/login").send(newUser);
    token = resLogin.body.data;
  });

  describe("users routes:", () => {
    it("(GET /api/user/search) should respond with the correct user with the name requested", async () => {
      // Note: user name must be sent in request query not request params
      const res = await testAgent.get("/api/user/search").query({ name: newUser.name });

      expect(res.status).toEqual(200);
      expect(res.body.data.name).toEqual(newUser.name);
      expect(res.body.data.email).toEqual(newUser.email);
    });

    it("GET /api/user/search with invalid name should respond with status 404 and '... no user with this name ...' message", async () => {
      const invalidName = "Unknown";

      const res = await testAgent.get("/api/user/search").query({ name: invalidName });

      expect(res.status).toEqual(404);
      expect(res.body.message).toMatch(/no user with this name/i);
      expect(res.body.message).toContain(invalidName);
    });
  });

  describe("todos routes:", () => {
    it("(PATCH /todo) with id and title: should respond with status 200 and the new todo", async () => {
      const oldTodo = { title: "read a book" };
      const newTitle = "write tests";
      const resTodo = await testAgent
        .post("/api/todo")
        .send(oldTodo)
        .set({ authorization: `Bearer ${token}` });

      const res = await testAgent
        .patch("/api/todo/" + resTodo.body.data._id)
        .send({ title: newTitle })
        .set({ authorization: `Bearer ${token}` });

      expect(res.status).toEqual(200);
      expect(res.body.data._id).toEqual(resTodo.body.data._id);
      expect(res.body.data.title).toEqual(newTitle);
    });

    it("(GET /api/todo/user): should respond with the user's all todos", async () => {
      const firstTodo = { title: "read a book" };
      const secondTodo = { title: "write tests" };
      await testAgent
        .post("/api/todo")
        .send(firstTodo)
        .set({ authorization: `Bearer ${token}` });
      await testAgent
        .post("/api/todo")
        .send(secondTodo)
        .set({ authorization: `Bearer ${token}` });

      const res = await testAgent
        .get("/api/todo/user")
        .set({ authorization: `Bearer ${token}` });

      expect(res.status).toEqual(200);
      expect(res.body.data).toHaveSize(2);
      expect(res.body.data.map((todo) => todo.title)).toContain(firstTodo.title);
      expect(res.body.data.map((todo) => todo.title)).toContain(secondTodo.title);
    });

    it("(GET /api/todo/user): (for a user hasn't any todo), should respond with status 200 and 'Couldn't find any todos ...' message", async () => {
      const res = await testAgent
        .get("/api/todo/user")
        .set({ authorization: `Bearer ${token}` });

      expect(res.status).toEqual(200);
      expect(res.body.message).toMatch(/couldn't find any todos/i);
    });
  });
});
