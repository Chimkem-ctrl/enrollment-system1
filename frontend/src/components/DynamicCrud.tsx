import React, { useState, useEffect } from 'react';
import axios from 'axios';

// Interfaces for our dynamic props
interface FieldConfig { name: string; placeholder: string; type: string; }
interface CrudProps { 
  title: string; 
  endpoint: string; 
  fields: FieldConfig[]; 
  isAdmin: boolean; 
}

export default function DynamicCrud({ title, endpoint, fields, isAdmin }: CrudProps) {
  const [dataList, setDataList] = useState<any[]>([]);
  const [formData, setFormData] = useState<any>({});
  const [editingId, setEditingId] = useState<number | null>(null);

  // Initialize empty form state based on provided fields
  useEffect(() => {
    const initialFormState: any = {};
    fields.forEach(field => initialFormState[field.name] = '');
    setFormData(initialFormState);
    fetchData();
  }, [endpoint, fields]);

  const fetchData = async () => {
    try {
      const response = await axios.get(endpoint);
      setDataList(response.data);
    } catch (error) {
      console.error(`Error fetching ${title}:`, error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return alert("Only Admins can add or update records.");

    try {
      if (editingId) {
        await axios.put(`${endpoint}${editingId}/`, formData);
        setEditingId(null);
      } else {
        await axios.post(endpoint, formData);
      }
      
      // Clear form
      const resetForm: any = {};
      fields.forEach(f => resetForm[f.name] = '');
      setFormData(resetForm);
      fetchData();
    } catch (error) {
      console.error("Error saving data:", error);
    }
  };

  const handleEdit = (item: any) => {
    setFormData({ ...item });
    setEditingId(item.id);
  };

  const handleDelete = async (id: number) => {
    if (!isAdmin) return alert("Only Admins can delete records.");
    try {
      await axios.delete(`${endpoint}${id}/`);
      fetchData();
    } catch (error) {
      console.error("Error deleting data:", error);
    }
  };

  return (
    <div className="crud-container">
      <h2>{title}</h2>

      {/* Only show the form if the user is an Admin */}
      {isAdmin && (
        <form onSubmit={handleSubmit} className="crud-form">
          {fields.map((field) => (
            <input
              key={field.name}
              type={field.type}
              name={field.name}
              placeholder={field.placeholder}
              value={formData[field.name] || ''}
              onChange={handleInputChange}
              required
            />
          ))}
          <button type="submit" className="btn-submit">
            {editingId ? 'Update' : 'Add'}
          </button>
        </form>
      )}

      {/* Data Table */}
      <table className="crud-table">
        <thead>
          <tr>
            <th>ID</th>
            {fields.map(f => <th key={f.name}>{f.placeholder}</th>)}
            {isAdmin && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {dataList.length === 0 ? (
            <tr><td colSpan={fields.length + 2}>No records found.</td></tr>
          ) : (
            dataList.map((item) => (
              <tr key={item.id}>
                <td>{item.id}</td>
                {fields.map(f => <td key={f.name}>{item[f.name]}</td>)}
                {/* Only show Action buttons if the user is an Admin */}
                {isAdmin && (
                  <td>
                    <button onClick={() => handleEdit(item)} className="btn-edit">Edit</button>
                    <button onClick={() => handleDelete(item.id)} className="btn-delete">Delete</button>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}