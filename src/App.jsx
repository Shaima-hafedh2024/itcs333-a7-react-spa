import React, { useState, useEffect } from 'react';

function ItemList({ items, onSelect }) {
  return (
    <section>
      <h2>Item List</h2>

      {items.length === 0 && <p>No items available.</p>}

      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onSelect(item)}
            >
              {item.name}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ItemDetail({ item, onBack }) {
  return (
    <section>
      <h2>{item.name}</h2>

      <p>Price: ${item.price ?? 0}</p>

      {item.description && (
        <p>{item.description}</p>
      )}

      <button type="button" onClick={onBack}>
        Back to list
      </button>
    </section>
  );
}

function AddItemForm({ onAdd }) {
  const [name, setName] = useState('');
  const [validationError, setValidationError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      setValidationError('Name is required.');
      return;
    }

    setValidationError('');
    setSubmitting(true);

    try {
      await onAdd({ name: trimmedName });
      setName('');
    } catch {
      setValidationError('Failed to add item.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <h2>Add New Item</h2>

      <form onSubmit={handleSubmit}>
        <label htmlFor="item-name">Name</label>

        <input
          id="item-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Enter item name"
        />

        <button type="submit" disabled={submitting}>
          {submitting ? 'Adding...' : 'Add Item'}
        </button>

        {validationError && (
          <p role="alert">{validationError}</p>
        )}
      </form>
    </section>
  );
}

export default function App() {
  const [items, setItems] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function fetchItems() {
      try {
        const response = await fetch('/api/items');

        if (!response.ok) {
          throw new Error('Failed to fetch items');
        }

        const data = await response.json();

        if (active) {
          setItems(data);
        }
      } catch {
        if (active) {
          setError('Error: Failed to load items.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchItems();

    return () => {
      active = false;
    };
  }, []);

  async function addItem(newItem) {
    const response = await fetch('/api/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(newItem),
    });

    if (!response.ok) {
      throw new Error('Failed to add item');
    }

    const createdItem = await response.json();

    setItems((previousItems) => [
      ...previousItems.filter(
        (item) => item.id !== createdItem.id
      ),
      createdItem,
    ]);

    try {
      const refreshedResponse = await fetch('/api/items');

      if (!refreshedResponse.ok) {
        throw new Error('Failed to refresh items');
      }

      const refreshedItems = await refreshedResponse.json();

      setItems(
        refreshedItems.some(
          (item) => item.id === createdItem.id
        )
          ? refreshedItems
          : [...refreshedItems, createdItem]
      );
    } catch {
      setError('Error: Failed to refresh items.');
    }
  }

  return (
    <main>
      <h1>Items</h1>

      {loading && (
        <p role="status">Loading...</p>
      )}

      {error && (
        <p role="alert">{error}</p>
      )}

      {!loading && (
        <>
          {selectedItem ? (
            <ItemDetail
              item={selectedItem}
              onBack={() => setSelectedItem(null)}
            />
          ) : (
            <ItemList
              items={items}
              onSelect={setSelectedItem}
            />
          )}

          <AddItemForm onAdd={addItem} />
        </>
      )}
    </main>
  );
}