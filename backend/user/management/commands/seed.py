from django.core.management import BaseCommand

# !/usr/bin/env python
"""
Database seeding script for test data
Run this with: ./manage.sh seed
"""

import os
import django
from datetime import date, timedelta
from decimal import Decimal

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from billing.models import Invoice, InvoiceItem
from user.models import User


def clear_data():
    """Clear existing invoice data only, keep users"""
    print("🗑️  Clearing existing invoice data...")
    Invoice.objects.all().delete()
    print("✅ Invoice data cleared (users preserved)")
    # NOTE: This function is not called by default - data is only added, not cleared


def create_users():
    """Create test users if they don't exist"""
    print("\n👤 Checking/creating test users...")

    users = []

    # Create main test user
    user1, created = User.objects.get_or_create(
        email='test@test.com',
        defaults={
            'name': 'Test User',
            'business_name': 'Test Business Inc',
            'phone': '+1234567890',
            'address': '123 Test Street',
            'city': 'Test City',
            'postal_code': '12345',
            'country': 'Test Country'
        }
    )
    if created:
        user1.set_password('testpass123')
        user1.save()
        print(f"  ✅ Created user: {user1.email}")
    else:
        print(f"  ℹ️  User already exists: {user1.email}")
    users.append(user1)

    # Create another test user
    user2, created = User.objects.get_or_create(
        email='demo@test.com',
        defaults={
            'name': 'Demo User',
            'business_name': 'Demo Corp',
            'phone': '+9876543210',
            'address': '456 Demo Avenue',
            'city': 'Demo City',
            'postal_code': '54321',
            'country': 'Demo Country'
        }
    )
    if created:
        user2.set_password('demopass123')
        user2.save()
        print(f"  ✅ Created user: {user2.email}")
    else:
        print(f"  ℹ️  User already exists: {user2.email}")
    users.append(user2)

    return users


def get_all_users():
    """Get all users in the database"""
    all_users = list(User.objects.all())
    print(f"\n📋 Found {len(all_users)} total user(s) in database")
    for user in all_users:
        print(f"   • {user.email} - {user.name}")
    return all_users


def create_invoices(users):
    """Create test invoices with different statuses for each user"""
    print("\n📄 Creating test invoices for all users...")

    invoices_data = [
        # Paid invoices
        {
            'client_name': 'Acme Corporation',
            'client_email': 'billing@acme.com',
            'client_address': '123 Business St, New York, NY 10001',
            'status': 'paid',
            'issue_date': date.today() - timedelta(days=60),
            'due_date': date.today() - timedelta(days=30),
            'items': [
                {'description': 'Web Development Services', 'quantity': 40, 'unit_price': Decimal('50.00')},
                {'description': 'UI/UX Design Consultation', 'quantity': 5, 'unit_price': Decimal('60.00')}
            ]
        },
        {
            'client_name': 'Tech Innovations Ltd',
            'client_email': 'accounts@techinnovations.com',
            'client_address': '789 Tech Park, Austin, TX 78701',
            'status': 'paid',
            'issue_date': date.today() - timedelta(days=45),
            'due_date': date.today() - timedelta(days=15),
            'items': [
                {'description': 'Software Consulting', 'quantity': 20, 'unit_price': Decimal('100.00')},
                {'description': 'Technical Documentation', 'quantity': 8, 'unit_price': Decimal('75.00')}
            ]
        },
        {
            'client_name': 'Global Enterprises',
            'client_email': 'finance@globalent.com',
            'client_address': '456 Corporate Blvd, Chicago, IL 60601',
            'status': 'paid',
            'issue_date': date.today() - timedelta(days=30),
            'due_date': date.today() - timedelta(days=7),
            'items': [
                {'description': 'Monthly Retainer', 'quantity': 1, 'unit_price': Decimal('3000.00')}
            ]
        },

        # Sent/Pending invoices
        {
            'client_name': 'TechStart Inc',
            'client_email': 'accounts@techstart.io',
            'client_address': '456 Innovation Ave, San Francisco, CA 94102',
            'status': 'sent',
            'issue_date': date.today() - timedelta(days=5),
            'due_date': date.today() + timedelta(days=25),
            'items': [
                {'description': 'Mobile App Development', 'quantity': 80, 'unit_price': Decimal('60.00')},
                {'description': 'API Integration', 'quantity': 10, 'unit_price': Decimal('50.00')}
            ]
        },
        {
            'client_name': 'StartUp Ventures',
            'client_email': 'billing@startupv.com',
            'client_address': '321 Startup Lane, Seattle, WA 98101',
            'status': 'sent',
            'issue_date': date.today() - timedelta(days=10),
            'due_date': date.today() + timedelta(days=20),
            'items': [
                {'description': 'Cloud Infrastructure Setup', 'quantity': 15, 'unit_price': Decimal('120.00')},
                {'description': 'Security Audit', 'quantity': 5, 'unit_price': Decimal('150.00')}
            ]
        },

        # Overdue invoices
        {
            'client_name': 'Global Solutions Ltd',
            'client_email': 'finance@globalsolutions.com',
            'client_address': '789 Corporate Blvd, London, UK',
            'status': 'overdue',
            'issue_date': date.today() - timedelta(days=45),
            'due_date': date.today() - timedelta(days=15),
            'items': [
                {'description': 'System Maintenance', 'quantity': 20, 'unit_price': Decimal('80.00')},
                {'description': 'Database Optimization', 'quantity': 10, 'unit_price': Decimal('90.00')}
            ]
        },
        {
            'client_name': 'Late Payer Corp',
            'client_email': 'ap@latepayer.com',
            'client_address': '999 Delay Street, Boston, MA 02101',
            'status': 'overdue',
            'issue_date': date.today() - timedelta(days=35),
            'due_date': date.today() - timedelta(days=5),
            'items': [
                {'description': 'Website Redesign', 'quantity': 50, 'unit_price': Decimal('70.00')}
            ]
        },

        # Draft invoices
        {
            'client_name': 'New Client Co',
            'client_email': 'info@newclient.com',
            'client_address': '555 Draft Ave, Miami, FL 33101',
            'status': 'draft',
            'issue_date': date.today(),
            'due_date': date.today() + timedelta(days=30),
            'items': [
                {'description': 'Project Discovery Phase', 'quantity': 10, 'unit_price': Decimal('100.00')},
                {'description': 'Initial Mockups', 'quantity': 5, 'unit_price': Decimal('80.00')}
            ]
        },
        {
            'client_name': 'Potential Client LLC',
            'client_email': 'contact@potential.com',
            'client_address': '777 Prospect Road, Denver, CO 80201',
            'status': 'draft',
            'issue_date': date.today(),
            'due_date': date.today() + timedelta(days=30),
            'items': [
                {'description': 'Consultation Services', 'quantity': 4, 'unit_price': Decimal('125.00')}
            ]
        },
    ]

    created_count = 0

    # Create invoices for each user
    for user in users:
        print(f"\n  Creating invoices for: {user.email}")
        for inv_data in invoices_data:
            # Copy the items before creating invoice
            items = inv_data['items'].copy()
            inv_data_copy = {k: v for k, v in inv_data.items() if k != 'items'}

            invoice = Invoice.objects.create(created_by=user, **inv_data_copy)

            for item_data in items:
                InvoiceItem.objects.create(invoice=invoice, **item_data)

            created_count += 1
            total = sum(item['quantity'] * item['unit_price'] for item in items)
            print(f"    ✅ {invoice.status}: {invoice.invoice_number} - ${total} ({invoice.client_name})")

    print(f"\n✅ Created {created_count} invoices total")


def print_summary():
    """Print summary of created data"""
    print("\n" + "=" * 60)
    print("📊 DATABASE SEED SUMMARY")
    print("=" * 60)

    users = User.objects.all()
    print(f"\n👥 Total Users: {users.count()}")
    for user in users:
        user_invoices = Invoice.objects.filter(created_by=user)
        print(f"   • {user.email} - {user_invoices.count()} invoices")

    invoices = Invoice.objects.all()
    print(f"\n📄 Total Invoices: {invoices.count()}")
    print(f"   • Draft: {invoices.filter(status='draft').count()}")
    print(f"   • Sent/Pending: {invoices.filter(status='sent').count()}")
    print(f"   • Paid: {invoices.filter(status='paid').count()}")
    print(f"   • Overdue: {invoices.filter(status='overdue').count()}")

    total_revenue = sum(inv.total_amount for inv in invoices)
    paid_revenue = sum(inv.total_amount for inv in invoices.filter(status='paid'))
    pending_revenue = sum(inv.total_amount for inv in invoices.filter(status='sent'))
    overdue_revenue = sum(inv.total_amount for inv in invoices.filter(status='overdue'))

    print(f"\n💰 Revenue Summary:")
    print(f"   • Total: ${total_revenue:,.2f}")
    print(f"   • Paid: ${paid_revenue:,.2f}")
    print(f"   • Pending: ${pending_revenue:,.2f}")
    print(f"   • Overdue: ${overdue_revenue:,.2f}")

    print("\n" + "=" * 60)
    print("🎉 Seeding completed successfully!")
    print("=" * 60)
    print("\n💡 Login credentials:")
    test_users = User.objects.filter(email__endswith='@test.com')
    for user in test_users:
        password = 'testpass123'
        print(f"   • {user.email} / {password}")

    print("\n💡 All users now have sample invoices to test with!")
    print("\n")



class Command(BaseCommand):
    def handle(self, *args, **options):
        print("🌱 Starting database seeding...")
        print("=" * 60)

        try:
            # Don't clear data - just add to existing
            test_users = create_users()  # Create/check test users
            all_users = get_all_users()  # Get all users including any registered ones

            if not all_users:
                print("\n⚠️  No users found! Creating sample invoices for test users only.")
                all_users = test_users

            create_invoices(all_users)  # Create invoices for ALL users
            print_summary()
        except Exception as e:
            print(f"\n❌ Error during seeding: {e}")
            import traceback
            traceback.print_exc()
            return 1

        return 0