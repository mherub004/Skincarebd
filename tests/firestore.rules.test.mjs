import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc } from "firebase/firestore";

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-skincarebd",
    firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8") }
  });
});
after(async () => { await env?.cleanup(); });

test("products are public-read but only custom-claim admins can write", async () => {
  const anon = env.unauthenticatedContext().firestore();
  const ordinary = env.authenticatedContext("ordinary-user").firestore();
  const admin = env.authenticatedContext("admin-user", { admin: true }).firestore();
  const product = { name: "Sample Serum", category: "Serum", price: "€10", image: "https://example.test/serum.jpg" };

  await assertSucceeds(getDocs(collection(anon, "products")));
  await assertFails(setDoc(doc(anon, "products/anon"), product));
  await assertFails(setDoc(doc(ordinary, "products/ordinary"), product));
  await assertSucceeds(setDoc(doc(admin, "products/sample"), product));
  await assertFails(setDoc(doc(ordinary, "products/sample"), { ...product, name: "Changed" }));
});

test("customers can submit validated orders but cannot read or alter orders", async () => {
  const anon = env.unauthenticatedContext().firestore();
  const admin = env.authenticatedContext("admin-user", { admin: true }).firestore();
  const product = { name: "Sample Serum", category: "Serum", price: "€10", image: "https://example.test/serum.jpg" };
  await assertSucceeds(setDoc(doc(admin, "products/sample"), product));

  await assertSucceeds(setDoc(doc(anon, "orders/order-1"), {
    customerName: "Demo Customer",
    customerPhone: "+491234567890",
    customerAddress: "Fictional Street 1",
    productId: "sample",
    productOrdered: "Sample Serum",
    price: "€10",
    date: serverTimestamp()
  }));
  await assertFails(getDoc(doc(anon, "orders/order-1")));
  await assertFails(setDoc(doc(anon, "orders/order-2"), {
    customerName: "Demo Customer", customerPhone: "123", customerAddress: "Fictional",
    productId: "missing", productOrdered: "Missing", price: "€1", date: serverTimestamp()
  }));
});
