import { NextResponse } from 'next/server';
import { sql } from '@vercel/postgres';

async function ensureTable() {
    await sql`
        CREATE TABLE IF NOT EXISTS feedback (
            id SERIAL PRIMARY KEY,
            section VARCHAR(50) NOT NULL,
            content TEXT NOT NULL,
            company_name VARCHAR(255),
            rating VARCHAR(20) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `;
}

// GET — fetch all good-rated feedback
export async function GET(request: Request) {
    try {
        await ensureTable();
        const { searchParams } = new URL(request.url);
        const ratingFilter = searchParams.get('rating') || 'good';

        const { rows } = await sql`
            SELECT * FROM feedback
            WHERE rating = ${ratingFilter}
            ORDER BY created_at DESC
        `;
        return NextResponse.json({ success: true, feedback: rows });
    } catch (error) {
        console.error('Error fetching feedback:', error);
        return NextResponse.json({ success: false, error: 'Database error' }, { status: 500 });
    }
}

// POST — save a feedback entry
export async function POST(request: Request) {
    try {
        await ensureTable();
        const body = await request.json();
        const { section, content, company_name, rating } = body;

        if (!section || !content || !rating) {
            return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 });
        }

        const result = await sql`
            INSERT INTO feedback (section, content, company_name, rating)
            VALUES (${section}, ${content}, ${company_name || ''}, ${rating})
            RETURNING id
        `;
        return NextResponse.json({ success: true, id: result.rows[0].id });
    } catch (error) {
        console.error('Error saving feedback:', error);
        return NextResponse.json({ success: false, error: 'Database error' }, { status: 500 });
    }
}

// DELETE — remove a feedback entry
export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');
        if (!id) return NextResponse.json({ success: false, error: 'Missing ID' }, { status: 400 });

        await sql`DELETE FROM feedback WHERE id = ${id}`;
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting feedback:', error);
        return NextResponse.json({ success: false, error: 'Database error' }, { status: 500 });
    }
}
