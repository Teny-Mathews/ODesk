"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.urls import path
from rentals import views

urlpatterns = [
    path('request/',views.RentalRequestCreateView.as_view(), name='rental-request'),
    path('myrentals/',views.TenantRentalListView.as_view(), name='my-rentals'),
    path('owner-requests/',views.OwnerRentalListView.as_view(), name='owner-rental-requests'),
    path('owner-requests/<int:pk>/decision/',views.RentalApprovalView.as_view(), name='rental-approval'),
    path('my-rentals/<int:pk>/cancel/',views.RentalCancelView.as_view(), name='rental-cancel'),
]