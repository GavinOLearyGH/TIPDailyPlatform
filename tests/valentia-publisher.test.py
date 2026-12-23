import datetime as dt, importlib.util, unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location('publisher',Path(__file__).resolve().parents[1]/'weather/publish-valentia.py')
p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
def xml(date,target='10:00:00',gust=True):
    d=date.isoformat()
    return f'<weatherdata created="{(date-dt.timedelta(days=1)).isoformat()}T20:00:00Z"><product><time datatype="forecast" from="{d}T{target}Z" to="{d}T{target}Z"><location latitude="51.9397" longitude="-10.2444"><temperature unit="celsius" value="14"/><windDirection deg="270"/><windSpeed mps="10"/>{'<windGust mps="15"/>' if gust else ''}<cloudiness percent="12"/></location></time><time datatype="forecast" from="{d}T{int(target[:2])-1:02d}:00:00Z" to="{d}T{target}Z"><location latitude="51.9397" longitude="-10.2444"><precipitation unit="mm" value="2"/><symbol id="Rain"/></location></time></product></weatherdata>'
class Forecast(unittest.TestCase):
    def test_summer_hour_mps_warning_and_partial_coverage(self):
        d=dt.date(2027,6,15);now=dt.datetime(2027,6,14,21,tzinfo=p.UTC)
        w=p.lock(xml(d,'09:00:00'),[{'event':'Wind'}],d,now)
        self.assertEqual(w['forecastValidAt'],'2027-06-15T09:00:00.000Z');self.assertEqual(w['mph'],22.4);self.assertEqual(w['gust'],33.6);self.assertEqual(w['sky'],'rain');self.assertEqual(w['recentPrecipMm'],2);self.assertEqual(w['precipCoverageHours'],1);self.assertEqual(len(w['warnings']),1)
    def test_winter_hour_previous_interval_preferred_latest_and_missing_gust(self):
        d=dt.date(2027,1,15);now=dt.datetime(2027,1,14,21,tzinfo=p.UTC)
        previous={'day':'2027-01-14','source':'Met Éireann','precipIntervals':[{'end':'2027-01-15T09:00:00.000Z','mm':1},{'end':'2027-01-15T10:00:00.000Z','mm':4}]}
        w=p.lock(xml(d,gust=False),[],d,now,previous)
        self.assertEqual(w['forecastValidAt'],'2027-01-15T10:00:00.000Z');self.assertIsNone(w['gust']);self.assertEqual(w['recentPrecipMm'],3);self.assertEqual(w['precipCoverageHours'],2)
    def test_wrong_hour_bad_warning_and_expired_day_fail_closed(self):
        d=dt.date(2027,6,15);now=dt.datetime(2027,6,14,21,tzinfo=p.UTC)
        with self.assertRaises(ValueError): p.lock(xml(d,'10:00:00'),[],d,now)
        with self.assertRaises(ValueError): p.lock(xml(d,'09:00:00'),{},d,now)
        with self.assertRaises(ValueError): p.lock(xml(d,'09:00:00'),[],d,dt.datetime(2027,6,15,1,tzinfo=p.UTC))
if __name__=='__main__':unittest.main()
