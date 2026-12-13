# Rental expiration

Run the expiration command periodically from the Django project environment:

```text
python manage.py expire_rentals
```

For example, a Unix-like deployment can run it hourly with cron:

```cron
0 * * * * cd /path/to/ODesk/backend && /path/to/venv/bin/python manage.py expire_rentals >> /path/to/logs/expire-rentals.log 2>&1
```

A platform scheduler can invoke the same command using the project's Python
environment. Monitor its summary output and nonzero exit status; any individual
failure is reported while remaining rentals continue to be processed.
