import React, { useState, useEffect } from 'react';
import { Button } from "/components/ui/button";
import { Input } from "/components/ui/input";
import { Label } from "/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Driver {
  id: string;
  name: string;
  phone?: string;
  vehicle?: string;
  notes?: string;
}

interface Trip {
  id: string;
  driverId: string;
  from: string;
  to: string;
  date: string;
  bookingNumber?: string;
  containerNumber?: string;
  billOfLading?: string;
  advance: number;
  delivery: number;
  driverFee: number;
  expenses: ExpenseItem[];
  notes?: string;
}

interface ExpenseItem {
  id: string;
  description: string;
  amount: number;
}

interface Vehicle {
  id: string;
  plateNumber: string;
  model?: string;
  capacity?: string;
  notes?: string;
}

const DriverAccountingSystem: React.FC = () => {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedDriver, setSelectedDriver] = useState<string>('');
  const [newDriver, setNewDriver] = useState({
    name: '',
    phone: '',
    vehicle: '',
    notes: ''
  });
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [newVehicle, setNewVehicle] = useState({
    plateNumber: '',
    model: '',
    capacity: '',
    notes: ''
  });
  const [newTrip, setNewTrip] = useState({
    from: '',
    to: '',
    date: new Date().toISOString().split('T')[0],
    bookingNumber: '',
    containerNumber: '',
    billOfLading: '',
    advance: 0,
    delivery: 0,
    driverFee: 0,
    expenses: [] as ExpenseItem[],
    notes: ''
  });
  const [expenseDescription, setExpenseDescription] = useState('');
  const [expenseAmount, setExpenseAmount] = useState(0);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [activeTab, setActiveTab] = useState<'drivers' | 'vehicles' | 'trips' | 'reports' | 'expenses'>('drivers');

  // تحميل البيانات من localStorage
  useEffect(() => {
    const savedDrivers = localStorage.getItem('drivers');
    const savedTrips = localStorage.getItem('trips');
    const savedVehicles = localStorage.getItem('vehicles');
    
    if (savedDrivers) setDrivers(JSON.parse(savedDrivers));
    if (savedTrips) setTrips(JSON.parse(savedTrips));
    if (savedVehicles) setVehicles(JSON.parse(savedVehicles));
  }, []);

  // حفظ البيانات في localStorage
  useEffect(() => {
    localStorage.setItem('drivers', JSON.stringify(drivers));
    localStorage.setItem('trips', JSON.stringify(trips));
    localStorage.setItem('vehicles', JSON.stringify(vehicles));
  }, [drivers, trips, vehicles]);

  // حفظ البيانات إلى ملف
  const saveToFile = () => {
    const data = {
      drivers,
      trips,
      vehicles,
      exportDate: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `حسابات_السائقين_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const exportDriverToExcel = (driverId: string) => {
    const driver = drivers.find(d => d.id === driverId);
    if (!driver) return;

    const BOM = '\uFEFF'; // Byte Order Mark for UTF-8 with BOM
    const driverTrips = trips.filter(trip => trip.driverId === driverId);
    
    const tripsCSV = driverTrips.map(trip => {
      const expensesTotal = Array.isArray(trip.expenses) ? trip.expenses.reduce((sum, expense) => sum + expense.amount, 0) : trip.expenses;
      return `"${trip.date}","${trip.from}","${trip.to}",${trip.advance},${expensesTotal},${trip.delivery},${trip.driverFee},"${trip.notes || ''}"`;
    }).join('\n');

    const totals = getDriverTotals(driverId);
    
    const csvContent = `${BOM}تقرير حساب السائق: ${driver.name}\n\n"التاريخ","من","إلى","العهدة","المصاريف","ناولون","أجرة السائق","ملاحظات"\n${tripsCSV}\n\n"الإجمالي",,,${totals.totalAdvance},${totals.totalExpenses},${totals.totalDelivery},${totals.totalDriverFee}\n"الصافي",,,${totals.netAmount},,,`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `تقرير_${driver.name}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  // استيراد البيانات من ملف
  const importFromFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        if (data.drivers) setDrivers(data.drivers);
        if (data.trips) setTrips(data.trips);
        if (data.vehicles) setVehicles(data.vehicles);
        alert('تم استيراد البيانات بنجاح');
      } catch (error) {
        alert('حدث خطأ في فتح الملف');
      }
    };
    reader.readAsText(file);
  };

  const addDriver = () => {
    if (newDriver.name.trim()) {
      const driver: Driver = {
        id: Date.now().toString(),
        ...newDriver
      };
      setDrivers([...drivers, driver]);
      setNewDriver({ name: '', phone: '', vehicle: '', notes: '' });
    }
  };

  const editDriver = (driver: Driver) => {
    setEditingDriver(driver);
    setNewDriver({
      name: driver.name,
      phone: driver.phone || '',
      vehicle: driver.vehicle || '',
      notes: driver.notes || ''
    });
  };

  const updateDriver = () => {
    if (editingDriver && newDriver.name.trim()) {
      setDrivers(drivers.map(driver => 
        driver.id === editingDriver.id 
          ? { ...driver, ...newDriver }
          : driver
      ));
      setEditingDriver(null);
      setNewDriver({ name: '', phone: '', vehicle: '', notes: '' });
    }
  };

  const cancelEdit = () => {
    setEditingDriver(null);
    setNewDriver({ name: '', phone: '', vehicle: '', notes: '' });
  };

  const addVehicle = () => {
    if (newVehicle.plateNumber.trim()) {
      const vehicle: Vehicle = {
        id: Date.now().toString(),
        ...newVehicle
      };
      setVehicles([...vehicles, vehicle]);
      setNewVehicle({ plateNumber: '', model: '', capacity: '', notes: '' });
      setEditingVehicle(null);
    }
  };

  const editVehicle = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    setNewVehicle({
      plateNumber: vehicle.plateNumber,
      model: vehicle.model || '',
      capacity: vehicle.capacity || '',
      notes: vehicle.notes || ''
    });
  };

  const updateVehicle = () => {
    if (editingVehicle && newVehicle.plateNumber.trim()) {
      const updatedVehicle: Vehicle = {
        ...editingVehicle,
        plateNumber: newVehicle.plateNumber,
        model: newVehicle.model,
        capacity: newVehicle.capacity,
        notes: newVehicle.notes
      };
      setVehicles(vehicles.map(vehicle => vehicle.id === editingVehicle.id ? updatedVehicle : vehicle));
      setNewVehicle({ plateNumber: '', model: '', capacity: '', notes: '' });
      setEditingVehicle(null);
    }
  };

  const cancelVehicleEdit = () => {
    setNewVehicle({ plateNumber: '', model: '', capacity: '', notes: '' });
    setEditingVehicle(null);
  };

  const addExpense = () => {
    if (expenseDescription.trim() && expenseAmount > 0) {
      const expense: ExpenseItem = {
        id: Date.now().toString(),
        description: expenseDescription,
        amount: expenseAmount
      };
      setNewTrip({
        ...newTrip,
        expenses: [...newTrip.expenses, expense]
      });
      setExpenseDescription('');
      setExpenseAmount(0);
    }
  };

  const addExpenseToDriver = () => {
    if (selectedDriver && expenseDescription.trim() && expenseAmount > 0) {
      const expense: ExpenseItem = {
        id: Date.now().toString(),
        description: expenseDescription,
        amount: expenseAmount
      };
      
      // إضافة المصروف إلى السائق المحدد
      const updatedTrips = trips.map(trip => {
        if (trip.driverId === selectedDriver) {
          return {
            ...trip,
            expenses: [...trip.expenses, expense]
          };
        }
        return trip;
      });
      
      setTrips(updatedTrips);
      setExpenseDescription('');
      setExpenseAmount(0);
      alert('تم إضافة المصروف بنجاح للسائق');
    }
  };

  const removeExpense = (expenseId: string) => {
    setNewTrip({
      ...newTrip,
      expenses: newTrip.expenses.filter(expense => expense.id !== expenseId)
    });
  };

  const addTrip = () => {
    if (selectedDriver && newTrip.from && newTrip.to) {
      const trip: Trip = {
        id: Date.now().toString(),
        driverId: selectedDriver,
        ...newTrip
      };
      setTrips([...trips, trip]);
      resetTripForm();
    }
  };

  const resetTripForm = () => {
    setNewTrip({
      from: '',
      to: '',
      date: new Date().toISOString().split('T')[0],
      bookingNumber: '',
      containerNumber: '',
      billOfLading: '',
      advance: 0,
      delivery: 0,
      driverFee: 0,
      expenses: [],
      notes: ''
    });
    setExpenseDescription('');
    setExpenseAmount(0);
    setEditingTrip(null);
  };

  const editTrip = (trip: Trip) => {
    setEditingTrip(trip);
    setSelectedDriver(trip.driverId);
    setNewTrip({
      from: trip.from,
      to: trip.to,
      date: trip.date,
      bookingNumber: trip.bookingNumber || '',
      containerNumber: trip.containerNumber || '',
      billOfLading: trip.billOfLading || '',
      advance: trip.advance,
      delivery: trip.delivery,
      driverFee: trip.driverFee,
      expenses: trip.expenses,
      notes: trip.notes || ''
    });
  };

  const updateTrip = () => {
    if (editingTrip && selectedDriver && newTrip.from && newTrip.to) {
      const updatedTrip: Trip = {
        ...editingTrip,
        driverId: selectedDriver,
        from: newTrip.from,
        to: newTrip.to,
        date: newTrip.date,
        bookingNumber: newTrip.bookingNumber,
        containerNumber: newTrip.containerNumber,
        billOfLading: newTrip.billOfLading,
        advance: newTrip.advance,
        delivery: newTrip.delivery,
        driverFee: newTrip.driverFee,
        expenses: newTrip.expenses,
        notes: newTrip.notes
      };
      setTrips(trips.map(trip => trip.id === editingTrip.id ? updatedTrip : trip));
      resetTripForm();
    }
  };

  const cancelTripEdit = () => {
    resetTripForm();
    setSelectedDriver('');
  };

  const deleteDriver = (id: string) => {
    setDrivers(drivers.filter(driver => driver.id !== id));
    setTrips(trips.filter(trip => trip.driverId !== id));
  };

  const deleteVehicle = (id: string) => {
    setVehicles(vehicles.filter(vehicle => vehicle.id !== id));
    // إزالة المركبة من السائقين المرتبطين بها
    setDrivers(drivers.map(driver => 
      driver.vehicle === id ? {...driver, vehicle: ''} : driver
    ));
  };

  const deleteTrip = (id: string) => {
    setTrips(trips.filter(trip => trip.id !== id));
  };

  const exportToExcel = () => {
    // تحويل البيانات إلى تنسيق CSV لتصدير Excel مع دعم اللغة العربية
    const BOM = '\uFEFF'; // Byte Order Mark for UTF-8 with BOM
    
    const driversCSV = drivers.map(driver => {
      const vehicle = vehicles.find(v => v.id === driver.vehicle);
      return `"${driver.name}","${driver.phone || ''}","${vehicle?.plateNumber || ''}","${driver.notes || ''}"`;
    }).join('\n');

    const tripsCSV = trips.map(trip => {
      const driver = drivers.find(d => d.id === trip.driverId);
      const vehicle = vehicles.find(v => v.id === driver?.vehicle);
      const expensesTotal = Array.isArray(trip.expenses) ? trip.expenses.reduce((sum, expense) => sum + expense.amount, 0) : trip.expenses;
      return `"${driver?.name || 'غير معروف'}","${vehicle?.plateNumber || ''}","${trip.from}","${trip.to}","${trip.date}",${trip.advance},${expensesTotal},${trip.delivery},${trip.driverFee},"${trip.notes || ''}"`;
    }).join('\n');

    const vehiclesCSV = vehicles.map(vehicle => 
      `"${vehicle.plateNumber}","${vehicle.model || ''}","${vehicle.capacity || ''}","${vehicle.notes || ''}"`
    ).join('\n');

    const csvContent = `${BOM}السائقين\n"الاسم","الهاتف","رقم المركبة","ملاحظات"\n${driversCSV}\n\nالمركبات\n"رقم اللوحة","الموديل","السعة","ملاحظات"\n${vehiclesCSV}\n\nالنقلات\n"السائق","رقم المركبة","من","إلى","التاريخ","العهدة","المصاريف","ناولون","أجرة السائق","ملاحظات"\n${tripsCSV}`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'حسابات_السائقين.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const getDriverTotals = (driverId: string) => {
    const driverTrips = trips.filter(trip => trip.driverId === driverId);
    const totalExpenses = driverTrips.reduce((sum, trip) => {
      const tripExpenses = trip.expenses.reduce((expenseSum, expense) => expenseSum + expense.amount, 0);
      return sum + tripExpenses;
    }, 0);
    
    return {
      totalAdvance: driverTrips.reduce((sum, trip) => sum + trip.advance, 0),
      totalExpenses,
      totalDelivery: driverTrips.reduce((sum, trip) => sum + trip.delivery, 0),
      totalDriverFee: driverTrips.reduce((sum, trip) => sum + trip.driverFee, 0),
      // السائق يأخذ العهدة فقط، الناولون للشركة
      netAmount: driverTrips.reduce((sum, trip) => {
        const tripExpenses = trip.expenses.reduce((expenseSum, expense) => expenseSum + expense.amount, 0);
        return sum + (trip.advance - tripExpenses);
      }, 0)
    };
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto">
        <header className="bg-white shadow-lg rounded-b-2xl p-6 md:p-8 mb-8">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center gap-4 mb-4 md:mb-0">
              <div className="relative">
                <img 
                  src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==" 
                  alt="شعار شركة تطوير اللوجستية"
                  className="w-16 h-16 md:w-20 md:h-20 rounded-lg shadow-lg object-contain bg-gradient-to-r from-orange-100 to-amber-100 p-2"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-orange-400/20 to-transparent rounded-lg"></div>
              </div>
              <div className="text-right">
                <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
                  نظام إدارة حسابات السائقين
                </h1>
                <p className="text-lg font-semibold text-slate-700 mt-1">
                  شركة تطوير اللوجستية
                </p>
                <p className="text-sm text-slate-500">
                  حلول متطورة للنقل والخدمات اللوجستية
                </p>
              </div>
            </div>
            <div className="bg-gradient-to-r from-orange-500 to-amber-500 text-white px-4 py-2 rounded-full text-sm font-medium shadow-lg">
              نظام محاسبي متطور
            </div>
          </div>
        </header>

        <div className="px-4 md:px-8">
          <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
            <div className="flex flex-wrap gap-3 mb-6">
              <Button 
                variant={activeTab === 'drivers' ? 'default' : 'outline'}
                onClick={() => setActiveTab('drivers')}
                className={`${activeTab === 'drivers' ? 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600' : 'hover:bg-orange-50 hover:border-orange-300'} transition-all duration-200 shadow-md`}
              >
                إدارة السائقين
              </Button>
              <Button 
                variant={activeTab === 'vehicles' ? 'default' : 'outline'}
                onClick={() => setActiveTab('vehicles')}
                className={`${activeTab === 'vehicles' ? 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600' : 'hover:bg-orange-50 hover:border-orange-300'} transition-all duration-200 shadow-md`}
              >
                إدارة المركبات
              </Button>
              <Button 
                variant={activeTab === 'trips' ? 'default' : 'outline'}
                onClick={() => setActiveTab('trips')}
                className={`${activeTab === 'trips' ? 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600' : 'hover:bg-orange-50 hover:border-orange-300'} transition-all duration-200 shadow-md`}
              >
                تسجيل النقلات
              </Button>
              <Button 
                variant={activeTab === 'reports' ? 'default' : 'outline'}
                onClick={() => setActiveTab('reports')}
                className={`${activeTab === 'reports' ? 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600' : 'hover:bg-orange-50 hover:border-orange-300'} transition-all duration-200 shadow-md`}
              >
                التقارير والإحصائيات
              </Button>
              <Button 
                variant={activeTab === 'expenses' ? 'default' : 'outline'}
                onClick={() => setActiveTab('expenses')}
                className={`${activeTab === 'expenses' ? 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600' : 'hover:bg-orange-50 hover:border-orange-300'} transition-all duration-200 shadow-md`}
              >
                تسجيل مصاريف السائقين
              </Button>
            </div>
            
            <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-200">
              <Button 
                variant="secondary" 
                onClick={exportToExcel}
                className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-md transition-all duration-200"
              >
                تصدير الكل لـ Excel
              </Button>
              <Button 
                variant="outline" 
                onClick={saveToFile}
                className="hover:bg-blue-50 hover:border-blue-300 shadow-md transition-all duration-200"
              >
                حفظ نسخة احتياطية
              </Button>
              <label className="cursor-pointer">
                <input 
                  type="file" 
                  accept=".json" 
                  onChange={importFromFile} 
                  className="hidden"
                />
                <Button variant="outline" asChild className="hover:bg-purple-50 hover:border-purple-300 shadow-md transition-all duration-200">
                  <span>استيراد بيانات</span>
                </Button>
              </label>
            </div>
          </div>

        {activeTab === 'drivers' && (
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="shadow-xl border-0 bg-gradient-to-br from-white to-slate-50">
              <CardHeader>
                <CardTitle>{editingDriver ? 'تعديل بيانات السائق' : 'إضافة سائق جديد'}</CardTitle>
                <CardDescription>{editingDriver ? 'قم بتعديل معلومات السائق' : 'أدخل معلومات السائق الجديد'}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="driverName">اسم السائق *</Label>
                  <Input
                    id="driverName"
                    value={newDriver.name}
                    onChange={(e) => setNewDriver({...newDriver, name: e.target.value})}
                    placeholder="اسم السائق"
                  />
                </div>
                <div>
                  <Label htmlFor="driverPhone">رقم الهاتف</Label>
                  <Input
                    id="driverPhone"
                    value={newDriver.phone}
                    onChange={(e) => setNewDriver({...newDriver, phone: e.target.value})}
                    placeholder="رقم الهاتف"
                  />
                </div>
                <div>
                  <Label htmlFor="driverVehicle">المركبة</Label>
                  <Select 
                    value={newDriver.vehicle} 
                    onValueChange={(value) => setNewDriver({...newDriver, vehicle: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="اختر المركبة" />
                    </SelectTrigger>
                    <SelectContent>
                      {vehicles.map((vehicle) => (
                        <SelectItem key={vehicle.id} value={vehicle.id}>
                          {vehicle.plateNumber} {vehicle.model && `- ${vehicle.model}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="driverNotes">ملاحظات</Label>
                  <Textarea
                    id="driverNotes"
                    value={newDriver.notes}
                    onChange={(e) => setNewDriver({...newDriver, notes: e.target.value})}
                    placeholder="ملاحظات عن السائق"
                    rows={3}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex gap-2">
                {editingDriver ? (
                  <>
                    <Button onClick={updateDriver} disabled={!newDriver.name.trim()}>
                      حفظ التعديلات
                    </Button>
                    <Button variant="outline" onClick={cancelEdit}>
                      إلغاء
                    </Button>
                  </>
                ) : (
                  <Button onClick={addDriver} disabled={!newDriver.name.trim()}>
                    إضافة السائق
                  </Button>
                )}
              </CardFooter>
            </Card>

            <Card className="shadow-xl border-0 bg-gradient-to-br from-white to-slate-50">
              <CardHeader className="bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-t-lg">
                <CardTitle className="text-white">قائمة السائقين</CardTitle>
                <CardDescription className="text-orange-100">جميع السائقين المسجلين في النظام</CardDescription>
              </CardHeader>
              <CardContent>
                {drivers.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    لا يوجد سائقين مسجلين بعد
                  </p>
                ) : (
                  <div className="space-y-3">
                    {drivers.map((driver) => (
                      <div key={driver.id} className="flex justify-between items-center p-3 border rounded-lg">
                        <div>
                          <h4 className="font-semibold">{driver.name}</h4>
                          {driver.phone && <p className="text-sm text-muted-foreground">{driver.phone}</p>}
                          {driver.vehicle && (
                            <p className="text-sm text-muted-foreground">
                              المركبة: {vehicles.find(v => v.id === driver.vehicle)?.plateNumber}
                            </p>
                          )}
                          {driver.notes && <p className="text-sm text-muted-foreground mt-1">{driver.notes}</p>}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => editDriver(driver)}
                          >
                            تعديل
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => deleteDriver(driver.id)}
                          >
                            حذف
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'vehicles' && (
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="shadow-xl border-0 bg-gradient-to-br from-white to-slate-50">
              <CardHeader>
                <CardTitle>{editingVehicle ? 'تعديل بيانات المركبة' : 'إضافة مركبة جديدة'}</CardTitle>
                <CardDescription>{editingVehicle ? 'قم بتعديل معلومات المركبة' : 'أدخل معلومات المركبة الجديدة'}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="plateNumber">رقم اللوحة *</Label>
                  <Input
                    id="plateNumber"
                    value={newVehicle.plateNumber}
                    onChange={(e) => setNewVehicle({...newVehicle, plateNumber: e.target.value})}
                    placeholder="رقم لوحة المركبة"
                  />
                </div>
                <div>
                  <Label htmlFor="vehicleModel">الموديل</Label>
                  <Input
                    id="vehicleModel"
                    value={newVehicle.model}
                    onChange={(e) => setNewVehicle({...newVehicle, model: e.target.value})}
                    placeholder="موديل المركبة"
                  />
                </div>
                <div>
                  <Label htmlFor="vehicleCapacity">سعة الشحن</Label>
                  <Input
                    id="vehicleCapacity"
                    value={newVehicle.capacity}
                    onChange={(e) => setNewVehicle({...newVehicle, capacity: e.target.value})}
                    placeholder="سعة الشحن (طن)"
                  />
                </div>
                <div>
                  <Label htmlFor="vehicleNotes">ملاحظات</Label>
                  <Textarea
                    id="vehicleNotes"
                    value={newVehicle.notes}
                    onChange={(e) => setNewVehicle({...newVehicle, notes: e.target.value})}
                    placeholder="ملاحظات عن المركبة"
                    rows={3}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex gap-2">
                {editingVehicle ? (
                  <>
                    <Button onClick={updateVehicle} disabled={!newVehicle.plateNumber.trim()}>
                      حفظ التعديلات
                    </Button>
                    <Button variant="outline" onClick={cancelVehicleEdit}>
                      إلغاء
                    </Button>
                  </>
                ) : (
                  <Button onClick={addVehicle} disabled={!newVehicle.plateNumber.trim()}>
                    إضافة المركبة
                  </Button>
                )}
              </CardFooter>
            </Card>

            <Card className="shadow-xl border-0 bg-gradient-to-br from-white to-slate-50">
              <CardHeader className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-t-lg">
                <CardTitle className="text-white">قائمة المركبات</CardTitle>
                <CardDescription className="text-blue-100">جميع المركبات المسجلة في النظام</CardDescription>
              </CardHeader>
              <CardContent>
                {vehicles.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    لا يوجد مركبات مسجلة بعد
                  </p>
                ) : (
                  <div className="space-y-3">
                    {vehicles.map((vehicle) => (
                      <div key={vehicle.id} className="flex justify-between items-center p-3 border rounded-lg">
                        <div>
                          <h4 className="font-semibold">{vehicle.plateNumber}</h4>
                          {vehicle.model && <p className="text-sm text-muted-foreground">{vehicle.model}</p>}
                          {vehicle.capacity && <p className="text-sm text-muted-foreground">السعة: {vehicle.capacity} طن</p>}
                          {vehicle.notes && <p className="text-sm text-muted-foreground mt-1">{vehicle.notes}</p>}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => editVehicle(vehicle)}
                          >
                            تعديل
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => deleteVehicle(vehicle.id)}
                          >
                            حذف
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'trips' && (
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="shadow-xl border-0 bg-gradient-to-br from-white to-slate-50">
              <CardHeader>
                <CardTitle>{editingTrip ? 'تعديل بيانات النقلة' : 'تسجيل نقلة جديدة'}</CardTitle>
                <CardDescription>{editingTrip ? 'قم بتعديل تفاصيل النقلة' : 'أدخل تفاصيل النقلة الجديدة'}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="driverSelect">اختر السائق *</Label>
                  <Select value={selectedDriver} onValueChange={setSelectedDriver}>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر السائق" />
                    </SelectTrigger>
                    <SelectContent>
                      {drivers.map((driver) => (
                        <SelectItem key={driver.id} value={driver.id}>
                          {driver.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="from">من *</Label>
                    <Input
                      id="from"
                      value={newTrip.from}
                      onChange={(e) => setNewTrip({...newTrip, from: e.target.value})}
                      placeholder="مكان التحميل"
                    />
                  </div>
                  <div>
                    <Label htmlFor="to">إلى *</Label>
                    <Input
                      id="to"
                      value={newTrip.to}
                      onChange={(e) => setNewTrip({...newTrip, to: e.target.value})}
                      placeholder="مكان التسليم"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="bookingNumber">رقم البوكينج</Label>
                    <Input
                      id="bookingNumber"
                      value={newTrip.bookingNumber}
                      onChange={(e) => setNewTrip({...newTrip, bookingNumber: e.target.value})}
                      placeholder="رقم البوكينج"
                    />
                  </div>
                  <div>
                    <Label htmlFor="containerNumber">رقم الحاوية</Label>
                    <Input
                      id="containerNumber"
                      value={newTrip.containerNumber}
                      onChange={(e) => setNewTrip({...newTrip, containerNumber: e.target.value})}
                      placeholder="رقم الحاوية"
                    />
                  </div>
                  <div>
                    <Label htmlFor="billOfLading">رقم البوليصة</Label>
                    <Input
                      id="billOfLading"
                      value={newTrip.billOfLading}
                      onChange={(e) => setNewTrip({...newTrip, billOfLading: e.target.value})}
                      placeholder="رقم البوليصة"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="date">التاريخ</Label>
                  <Input
                    id="date"
                    type="date"
                    value={newTrip.date}
                    onChange={(e) => setNewTrip({...newTrip, date: e.target.value})}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="advance">العهدة (جنية)</Label>
                    <Input
                      id="advance"
                      type="number"
                      value={newTrip.advance}
                      onChange={(e) => setNewTrip({...newTrip, advance: Number(e.target.value)})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="delivery">ناولون (جنية)</Label>
                    <Input
                      id="delivery"
                      type="number"
                      value={newTrip.delivery}
                      onChange={(e) => setNewTrip({...newTrip, delivery: Number(e.target.value)})}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="driverFee">أجرة السائق (جنية)</Label>
                  <Input
                    id="driverFee"
                    type="number"
                    value={newTrip.driverFee}
                    onChange={(e) => setNewTrip({...newTrip, driverFee: Number(e.target.value)})}
                  />
                </div>
                <div>
                  <Label>المصاريف</Label>
                  <div className="space-y-2 mb-2">
                    <div className="flex gap-2">
                      <Input
                        value={expenseDescription}
                        onChange={(e) => setExpenseDescription(e.target.value)}
                        placeholder="وصف المصروف"
                      />
                      <Input
                        type="number"
                        value={expenseAmount}
                        onChange={(e) => setExpenseAmount(Number(e.target.value))}
                        placeholder="المبلغ"
                      />
                      <Button onClick={addExpense} disabled={!expenseDescription.trim() || expenseAmount <= 0}>
                        إضافة
                      </Button>
                    </div>
                    {newTrip.expenses.length > 0 && (
                      <div className="border rounded-lg p-2">
                        {newTrip.expenses.map((expense) => (
                          <div key={expense.id} className="flex justify-between items-center py-1">
                            <span className="text-sm">{expense.description}: {expense.amount} ج</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeExpense(expense.id)}
                            >
                              حذف
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <Label htmlFor="tripNotes">ملاحظات النقلة</Label>
                  <Textarea
                    id="tripNotes"
                    value={newTrip.notes}
                    onChange={(e) => setNewTrip({...newTrip, notes: e.target.value})}
                    placeholder="ملاحظات عن النقلة"
                    rows={3}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex gap-2">
                {editingTrip ? (
                  <>
                    <Button 
                      onClick={updateTrip} 
                      disabled={!selectedDriver || !newTrip.from || !newTrip.to}
                    >
                      حفظ التعديلات
                    </Button>
                    <Button variant="outline" onClick={cancelTripEdit}>
                      إلغاء
                    </Button>
                  </>
                ) : (
                  <Button 
                    onClick={addTrip} 
                    disabled={!selectedDriver || !newTrip.from || !newTrip.to}
                  >
                    تسجيل النقلة
                  </Button>
                )}
              </CardFooter>
            </Card>

            <Card className="shadow-xl border-0 bg-gradient-to-br from-white to-slate-50">
              <CardHeader className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white rounded-t-lg">
                <CardTitle className="text-white">سجل النقلات</CardTitle>
                <CardDescription className="text-purple-100">جميع النقلات المسجلة في النظام</CardDescription>
              </CardHeader>
              <CardContent>
                {trips.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    لا يوجد نقلات مسجلة بعد
                  </p>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {trips.map((trip) => {
                      const driver = drivers.find(d => d.id === trip.driverId);
                      return (
                        <div key={trip.id} className="p-3 border rounded-lg">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="font-semibold">{driver?.name || 'غير معروف'}</h4>
                              {driver?.vehicle && (
                                <p className="text-sm text-muted-foreground">
                                  المركبة: {vehicles.find(v => v.id === driver.vehicle)?.plateNumber}
                                </p>
                              )}
                              {trip.bookingNumber && (
                                <p className="text-sm text-muted-foreground">
                                  البوكينج: {trip.bookingNumber}
                                </p>
                              )}
                              <p className="text-sm text-muted-foreground">
                                {trip.from} → {trip.to}
                              </p>
                              <p className="text-sm text-muted-foreground">{trip.date}</p>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => editTrip(trip)}
                              >
                                تعديل
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => deleteTrip(trip.id)}
                              >
                                حذف
                              </Button>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>العهدة: {trip.advance} ج</div>
                            <div>المصاريف: {Array.isArray(trip.expenses) ? trip.expenses.reduce((sum, expense) => sum + expense.amount, 0) : trip.expenses} ج</div>
                            <div>ناولون: {trip.delivery} ج</div>
                            <div>أجرة السائق: {trip.driverFee} ج</div>
                          </div>
                          {Array.isArray(trip.expenses) && trip.expenses.length > 0 && (
                            <div className="mt-2">
                              <p className="text-sm font-medium">تفاصيل المصاريف:</p>
                              {trip.expenses.map((expense) => (
                                <p key={expense.id} className="text-sm text-muted-foreground">
                                  - {expense.description}: {expense.amount} ج
                                </p>
                              ))}
                            </div>
                          )}
                          {trip.notes && (
                            <p className="text-sm text-muted-foreground mt-2">{trip.notes}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'expenses' && (
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="shadow-xl border-0 bg-gradient-to-br from-white to-slate-50">
              <CardHeader>
                <CardTitle>تسجيل مصاريف السائقين</CardTitle>
                <CardDescription>سجل المصاريف اليومية للسائقين</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="expenseDriverSelect">اختر السائق *</Label>
                  <Select value={selectedDriver} onValueChange={setSelectedDriver}>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر السائق" />
                    </SelectTrigger>
                    <SelectContent>
                      {drivers.map((driver) => (
                        <SelectItem key={driver.id} value={driver.id}>
                          {driver.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="expenseBookingNumber">رقم البوكينج</Label>
                    <Input
                      id="expenseBookingNumber"
                      value={newTrip.bookingNumber}
                      onChange={(e) => setNewTrip({...newTrip, bookingNumber: e.target.value})}
                      placeholder="رقم البوكينج"
                    />
                  </div>
                  <div>
                    <Label htmlFor="expenseContainerNumber">رقم الحاوية</Label>
                    <Input
                      id="expenseContainerNumber"
                      value={newTrip.containerNumber}
                      onChange={(e) => setNewTrip({...newTrip, containerNumber: e.target.value})}
                      placeholder="رقم الحاوية"
                    />
                  </div>
                  <div>
                    <Label htmlFor="expenseBillOfLading">رقم البوليصة</Label>
                    <Input
                      id="expenseBillOfLading"
                      value={newTrip.billOfLading}
                      onChange={(e) => setNewTrip({...newTrip, billOfLading: e.target.value})}
                      placeholder="رقم البوليصة"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="expenseDate">التاريخ</Label>
                  <Input
                    id="expenseDate"
                    type="date"
                    value={newTrip.date}
                    onChange={(e) => setNewTrip({...newTrip, date: e.target.value})}
                  />
                </div>
                <div>
                  <Label>المصاريف</Label>
                  <div className="space-y-2 mb-2">
                    <div className="flex gap-2">
                      <Input
                        value={expenseDescription}
                        onChange={(e) => setExpenseDescription(e.target.value)}
                        placeholder="وصف المصروف"
                      />
                      <Input
                        type="number"
                        value={expenseAmount}
                        onChange={(e) => setExpenseAmount(Number(e.target.value))}
                        placeholder="المبلغ"
                      />
                      <Button onClick={addExpense} disabled={!expenseDescription.trim() || expenseAmount <= 0}>
                        إضافة
                      </Button>
                    </div>
                    {newTrip.expenses.length > 0 && (
                      <div className="border rounded-lg p-2">
                        {newTrip.expenses.map((expense) => (
                          <div key={expense.id} className="flex justify-between items-center py-1">
                            <span className="text-sm">{expense.description}: {expense.amount} ج</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeExpense(expense.id)}
                            >
                              حذف
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex gap-2">
                <Button 
                  onClick={addExpenseToDriver} 
                  disabled={!selectedDriver || newTrip.expenses.length === 0}
                >
                  إضافة مصاريف للسائق
                </Button>
              </CardFooter>
            </Card>

            <Card className="shadow-xl border-0 bg-gradient-to-br from-white to-slate-50">
              <CardHeader className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-t-lg">
                <CardTitle className="text-white">مصاريف السائق المحدد</CardTitle>
                <CardDescription className="text-emerald-100">جميع المصاريف المسجلة للسائق المختار</CardDescription>
              </CardHeader>
              <CardContent>
                {selectedDriver ? (
                  (() => {
                    const driverTrips = trips.filter(trip => trip.driverId === selectedDriver);
                    const driverExpenses = driverTrips.flatMap(trip => 
                      Array.isArray(trip.expenses) ? trip.expenses : []
                    );
                    
                    return driverExpenses.length === 0 ? (
                      <p className="text-muted-foreground text-center py-8">
                        لا يوجد مصاريف مسجلة لهذا السائق
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {driverExpenses.map((expense) => (
                          <div key={expense.id} className="flex justify-between items-center p-3 border rounded-lg">
                            <div>
                              <h4 className="font-semibold">{expense.description}</h4>
                              <p className="text-sm text-muted-foreground">{expense.amount} ج</p>
                            </div>
                          </div>
                        ))}
                        <div className="border-t pt-2 mt-2">
                          <p className="font-semibold">
                            إجمالي مصاريف السائق: {driverExpenses.reduce((sum, expense) => sum + expense.amount, 0)} ج
                          </p>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <p className="text-muted-foreground text-center py-8">
                    يرجى اختيار سائق لعرض مصاريفه
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="space-y-6">
            <Card className="shadow-xl border-0 bg-gradient-to-br from-white to-slate-50">
              <CardHeader className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-t-lg">
                <CardTitle className="text-white">إحصائيات عامة</CardTitle>
                <CardDescription className="text-indigo-100">نظرة عامة على كل الحسابات</CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid md:grid-cols-4 gap-4">
                  <div className="text-center p-6 bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200">
                    <div className="text-3xl font-bold mb-2">{drivers.length}</div>
                    <div className="text-blue-100 font-medium">عدد السائقين</div>
                  </div>
                  <div className="text-center p-6 bg-gradient-to-br from-green-500 to-green-600 text-white rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200">
                    <div className="text-3xl font-bold mb-2">{trips.length}</div>
                    <div className="text-green-100 font-medium">عدد النقلات</div>
                  </div>
                  <div className="text-center p-6 bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200">
                    <div className="text-3xl font-bold mb-2">
                      {trips.reduce((sum, trip) => sum + trip.delivery, 0)} ج
                    </div>
                    <div className="text-purple-100 font-medium">إجمالي الناولون</div>
                  </div>
                  <div className="text-center p-6 bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200">
                    <div className="text-3xl font-bold mb-2">
                      {trips.reduce((sum, trip) => sum + trip.driverFee, 0)} ج
                    </div>
                    <div className="text-orange-100 font-medium">إجمالي أجور السائقين</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-xl border-0 bg-gradient-to-br from-white to-slate-50">
              <CardHeader className="bg-gradient-to-r from-slate-600 to-slate-700 text-white rounded-t-lg">
                <CardTitle className="text-white">حسابات السائقين</CardTitle>
                <CardDescription className="text-slate-200">تفاصيل الحسابات لكل سائق</CardDescription>
              </CardHeader>
              <CardContent>
                {drivers.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    لا يوجد سائقين مسجلين بعد
                  </p>
                ) : (
                  <div className="space-y-4">
                    {drivers.map((driver) => {
                      const totals = getDriverTotals(driver.id);
                      const driverTrips = trips.filter(trip => trip.driverId === driver.id);
                      
                      return (
                        <div key={driver.id} className="p-6 border-0 rounded-xl shadow-lg bg-gradient-to-br from-white to-slate-50 hover:shadow-xl transition-all duration-300">
                          <h4 className="font-semibold text-lg mb-3">{driver.name}</h4>
                          
                          <div className="grid md:grid-cols-4 gap-4 mb-4">
                            <div className="text-center p-4 bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-lg shadow-md">
                              <div className="text-2xl font-bold mb-1">{totals.totalAdvance} ج</div>
                              <div className="text-sm text-blue-100">إجمالي العهدة</div>
                            </div>
                            <div className="text-center p-4 bg-gradient-to-br from-red-500 to-red-600 text-white rounded-lg shadow-md">
                              <div className="text-2xl font-bold mb-1">{totals.totalExpenses} ج</div>
                              <div className="text-sm text-red-100">إجمالي المصاريف</div>
                            </div>
                            <div className="text-center p-4 bg-gradient-to-br from-green-500 to-green-600 text-white rounded-lg shadow-md">
                              <div className="text-2xl font-bold mb-1">{totals.totalDelivery} ج</div>
                              <div className="text-sm text-green-100">إجمالي الناولون</div>
                            </div>
                            <div className="text-center p-4 bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-lg shadow-md">
                              <div className="text-2xl font-bold mb-1">{totals.totalDriverFee} ج</div>
                              <div className="text-sm text-orange-100">إجمالي الأجرة</div>
                            </div>
                          </div>

                          <div className="text-center p-4 bg-gradient-to-r from-slate-700 to-slate-800 text-white rounded-xl shadow-lg">
                            <div className="text-2xl font-bold mb-2">
                              {totals.netAmount >= 0 ? 'مدين' : 'دائن'}: {Math.abs(totals.netAmount)} ج
                            </div>
                            <div className="text-sm text-slate-200">
                              {totals.netAmount >= 0 ? 'المبلغ المستحق على السائق للشركة' : 'المبلغ المستحق للسائق من الشركة'}
                            </div>
                            <div className="text-xs text-slate-300 mt-1">
                              (العهدة - المصاريف فقط)
                            </div>
                          </div>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="mt-4 w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white border-0 shadow-md"
                            onClick={() => exportDriverToExcel(driver.id)}
                          >
                            تصدير تقرير السائق
                          </Button>

                          {driverTrips.length > 0 && (
                            <div className="mt-3">
                              <h5 className="font-semibold mb-2">تفاصيل النقلات:</h5>
                              <div className="space-y-2 text-sm">
                                {driverTrips.map((trip) => {
                                  const tripExpenses = Array.isArray(trip.expenses) ? 
                                    trip.expenses.reduce((sum, expense) => sum + expense.amount, 0) : 
                                    (typeof trip.expenses === 'number' ? trip.expenses : 0);
                                  return (
                                    <div key={trip.id} className="flex justify-between border-b pb-1">
                                      <span>{trip.from} → {trip.to}</span>
                                      <span>{trip.advance - tripExpenses} ج</span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};

export default DriverAccountingSystem;