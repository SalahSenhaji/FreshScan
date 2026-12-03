import unittest

from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from db_models import Alert, Base, Camera, Inspection, Placement, Product, Shelf, Zone
from models import InspectionInput
from routes.alerts import get_alerts
from routes.inspections import create_inspection


class AlertEscalationTest(unittest.TestCase):
    # Starts each test with an empty database and one active placement.
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.db = Session(engine)
        self.addCleanup(self.db.close)
        self.db.add_all([
            Shelf(shelf_id=1, code="S1", name="Test shelf"),
            Zone(zone_id=1, shelf_id=1, row_number=1, column_number=1, zone_code="A1"),
            Camera(camera_id=1, shelf_id=1, name="Test camera", status="Active"),
            Product(product_id=1, name="Test bananas"),
            Placement(placement_id=1, zone_id=1, product_id=1, status="Active"),
        ])
        self.db.commit()

    # Sends an inspection to the same API handler the app uses.
    def inspect(self, classification):
        return create_inspection(
            InspectionInput(zone_id=1, camera_id=1, classification=classification),
            db=self.db,
        )

    # Gets the alert data that Flutter and the dashboard receive.
    def alerts(self):
        return get_alerts(limit=100, offset=0, db=self.db)

    # Checks that a worse inspection updates the same alert.
    def test_bad_upgrades_the_pending_medium_alert(self):
        first = self.inspect("Medium")
        before = self.alerts()[0]
        self.assertTrue(first["alert_created"])

        worse = self.inspect("Bad")
        after, = self.alerts()
        self.assertFalse(worse["alert_created"])
        self.assertEqual(after["alert_id"], before["alert_id"])
        self.assertEqual(after["created_at"], before["created_at"])
        self.assertEqual(after["status"], "Pending")
        self.assertEqual(after["classification"], "Bad")
        self.assertEqual(after["inspection_id"], worse["data"].inspection_id)
        self.assertEqual(
            self.db.get(Inspection, before["inspection_id"]).classification, "Medium"
        )

    # Checks that later inspections do not lower or duplicate a bad alert.
    def test_bad_alert_stays_bad(self):
        self.inspect("Bad")
        before, = self.alerts()

        for classification in ("Medium", "Good", "Bad"):
            with self.subTest(classification=classification):
                self.assertFalse(self.inspect(classification)["alert_created"])
                self.assertEqual(self.alerts(), [before])

    # Checks that a resolved alert stays in the history unchanged.
    def test_resolved_alert_is_not_rewritten(self):
        self.inspect("Medium")
        alert = self.db.scalar(select(Alert))
        alert.status = "Resolved"
        self.db.commit()
        before, = self.alerts()

        self.assertTrue(self.inspect("Bad")["alert_created"])
        results = {row["status"]: row for row in self.alerts()}
        self.assertEqual(results["Resolved"], before)
        self.assertEqual(results["Pending"]["classification"], "Bad")

    # Checks that an alert from the previous placement does not block a new one.
    def test_alerts_are_separate_for_each_placement(self):
        self.inspect("Medium")
        before, = self.alerts()
        self.db.get(Placement, 1).status = "Removed"
        self.db.add(Placement(zone_id=1, product_id=1, status="Active"))
        self.db.commit()

        self.assertTrue(self.inspect("Bad")["alert_created"])
        results = {row["classification"]: row for row in self.alerts()}
        self.assertEqual(results["Medium"], before)
        self.assertNotEqual(results["Bad"]["alert_id"], before["alert_id"])


if __name__ == "__main__":
    unittest.main()
