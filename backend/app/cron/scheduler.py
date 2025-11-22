from datetime import date
from typing import Optional

import httpx
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger

from ..core.settings import Settings
from ..services.reminder_service import emit_monthly_reminder


def create_scheduler(settings: Settings, http_client: httpx.AsyncClient) -> Optional[AsyncIOScheduler]:
  if not settings.reminder_active:
    return None
  scheduler = AsyncIOScheduler(timezone=settings.reminder_cron_tz)

  async def job():
    today = date.today()
    next_month = today.month % 12 + 1
    year = today.year + (1 if today.month == 12 else 0)
    first_next_month = date(year, next_month, 1)
    last_day = first_next_month - date.resolution
    target_day = last_day - date.resolution * 7
    if today != target_day:
      return
    try:
      await emit_monthly_reminder(last_day, http_client, settings)
    except Exception as exc:  # pragma: no cover - logged only
      print(f"[Reminders] Erreur cron: {exc}")

  scheduler.add_job(job, CronTrigger(hour=9, minute=0))
  return scheduler
